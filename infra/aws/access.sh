#!/usr/bin/env bash
# Gives someone limited access to FoodExploria's AWS project, changes it, or takes it away.
#
#   ./access.sh list                              who has access made by this script
#   ./access.sh grant NAME [viewer|operator]      give NAME access (viewer if you leave it out)
#   ./access.sh grant NAME operator --new-key     change their level and give them a new key
#   ./access.sh revoke NAME                       take NAME's access away; their key stops working
#   ./access.sh remove-all                        revoke everyone and delete the groups (teardown uses this)
#
# Add --dry-run to see what would happen, or --yes to skip the questions.
#
# Levels:
#   viewer    see the server's state, metrics, snapshots and static IP; list and download dish photos
#   operator  everything a viewer can, plus start, stop, restart and snapshot the server, and upload
#             or delete dish photos
# Neither level can delete the server, read database backups, change IAM or see billing.
#
# Each person gets an IAM user called foodexploria-NAME with an access key for the AWS CLI. Users like
# this can't sign in to the AWS console. To give someone full access with their own console sign-in,
# invite them in AWS Settings > Team instead (see infra/aws/README.md).
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

VIEWERS="${APP}-viewers"
OPERATORS="${APP}-operators"
VIEWER_POLICY="${APP}-people-viewer"
OPERATOR_POLICY="${APP}-people-operator"

usage() { sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

user_for() {
  local name="$1"
  [[ "$name" =~ ^[a-z0-9][a-z0-9.-]{0,39}$ ]] \
    || die "use a short name of lowercase letters, digits, dots or dashes, like ravi or ravi.k"
  [[ "$name" != app ]] || die "the name app is taken by the app's own user"
  printf '%s-%s\n' "$APP" "$name"
}

# True if the user exists and was made by this script (so the app's own user is never touched).
is_person() {
  local user="$1"
  exists iam get-user --user-name "$1" || return 1
  [[ "$(aws_read iam get-user --user-name "$user" | jq -r .User.Path)" == "$PEOPLE_PATH" ]] \
    || die "$user exists but wasn't made by access.sh, so it's left alone"
}

ensure_groups() {
  step "Access groups"
  local viewer_arn operator_arn group
  viewer_arn="$(ensure_policy "$VIEWER_POLICY" "$POLICY_DIR/people-viewer-policy.json" \
    "FoodExploria viewer: see the server and dish photos")"
  operator_arn="$(ensure_policy "$OPERATOR_POLICY" "$POLICY_DIR/people-operator-policy.json" \
    "FoodExploria operator: start, stop and snapshot the server, manage dish photos")"
  for group in "$VIEWERS" "$OPERATORS"; do
    if ! exists iam get-group --group-name "$group"; then
      aws_write iam create-group --group-name "$group" --path "$PEOPLE_PATH" >/dev/null
      ok "Created group $group"
    fi
  done
  aws_write iam attach-group-policy --group-name "$VIEWERS" --policy-arn "$viewer_arn"
  aws_write iam attach-group-policy --group-name "$OPERATORS" --policy-arn "$viewer_arn"
  aws_write iam attach-group-policy --group-name "$OPERATORS" --policy-arn "$operator_arn"
  ok "$VIEWERS and $OPERATORS have their policies"
}

grant() {
  local name="${1:-}" level="${2:-viewer}" new_key="${3:-0}" user group other keys json
  [[ -n "$name" ]] || usage 1
  user="$(user_for "$name")"
  case "$level" in
    viewer) group="$VIEWERS"; other="$OPERATORS" ;;
    operator) group="$OPERATORS"; other="$VIEWERS" ;;
    *) die "the level is viewer or operator, not $level" ;;
  esac

  ensure_groups
  step "Access for $name ($level)"
  if is_person "$user"; then
    ok "IAM user $user already exists"
    aws_write iam tag-user --user-name "$user" --tags "Key=access,Value=$level"
  else
    aws_write iam create-user --user-name "$user" --path "$PEOPLE_PATH" --tags \
      "Key=app,Value=$APP" "Key=access,Value=$level" "Key=granted-on,Value=$(date -u +%Y-%m-%d)" >/dev/null
    ok "Created IAM user $user (no console password, keys only)"
  fi
  if (( ! DRY_RUN )) && aws_read iam list-groups-for-user --user-name "$user" \
      | jq -e --arg g "$other" '.Groups[] | select(.GroupName == $g)' >/dev/null; then
    aws_write iam remove-user-from-group --user-name "$user" --group-name "$other"
    ok "Removed from $other"
  fi
  aws_write iam add-user-to-group --user-name "$user" --group-name "$group"
  ok "In $group"

  keys=0
  if exists iam get-user --user-name "$user"; then   # in a dry run a new user doesn't exist yet
    keys="$(aws_read iam list-access-keys --user-name "$user" | jq '.AccessKeyMetadata | length')"
  fi
  if (( keys > 0 && ! new_key )); then
    ok "Already has $keys access key(s); their level changed, the key stays the same"
    return 0
  fi
  (( keys < 2 )) || die "$user already has 2 keys. Revoke and grant again, or delete one with:
  aws iam delete-access-key --user-name $user --access-key-id <key id>"
  confirm "Make an access key for $name? Anyone holding it gets $level access until you revoke it." \
    || { note "No key made. $name can't use the access until they have one."; return 0; }
  if (( DRY_RUN )); then
    aws_write iam create-access-key --user-name "$user"
    return 0
  fi
  json="$(awscli iam create-access-key --user-name "$user")"
  save_access_key "$user" "$json"
  say
  say "  Send that file to $name privately (not by plain email or a group chat), then delete your copy."
  say "  On their computer they run:"
  say "    aws configure --profile $APP        (paste the key ID and secret, Region $REGION, output json)"
  say "    aws lightsail get-instance-state --instance-name $INSTANCE --profile $APP"
}

revoke() {
  local name="${1:-}" user
  [[ -n "$name" ]] || usage 1
  user="$(user_for "$name")"
  step "Remove access for $name"
  is_person "$user" || { note "$name has no access made by this script. Nothing to do."; return 0; }
  confirm "Remove $name's access? Their keys stop working right away." || die "Stopped. Nothing was changed."
  delete_user "$user"
}

list() {
  step "People with access made by access.sh"
  local users user level keys
  users="$(aws_read iam list-users --path-prefix "$PEOPLE_PATH" | jq -r '.Users[].UserName')"
  if [[ -z "$users" ]]; then
    note "Nobody yet."
  fi
  for user in $users; do
    level="$(aws_read iam list-groups-for-user --user-name "$user" \
      | jq -r --arg v "$VIEWERS" --arg o "$OPERATORS" \
        '[.Groups[].GroupName | if . == $o then "operator" elif . == $v then "viewer" else . end] | join(", ")')"
    keys="$(aws_read iam list-access-keys --user-name "$user" \
      | jq -r '[.AccessKeyMetadata[] | "key ending \(.AccessKeyId[-4:]) \(.Status | ascii_downcase) since \(.CreateDate[:10])"] | join("; ")')"
    say "  ${user#"$APP"-}: ${level:-no level}; ${keys:-no key}"
  done
  note "People you invited in AWS Settings > Team aren't listed here; see that page for them."
}

remove_all() {
  step "Remove everyone's access and the access groups"
  local users user group
  users="$(aws_read iam list-users --path-prefix "$PEOPLE_PATH" | jq -r '.Users[].UserName')"
  [[ -n "$users" ]] && say "  This removes: $(tr '\n' ' ' <<<"$users")"
  confirm "Remove all of it?" || die "Stopped. Nothing was changed."
  for user in $users; do delete_user "$user"; done
  for group in "$VIEWERS" "$OPERATORS"; do
    if exists iam get-group --group-name "$group"; then
      for user in $(aws_read iam get-group --group-name "$group" | jq -r '.Users[].UserName'); do
        aws_write iam remove-user-from-group --group-name "$group" --user-name "$user"; done
      for arn in $(aws_read iam list-attached-group-policies --group-name "$group" | jq -r '.AttachedPolicies[].PolicyArn'); do
        aws_write iam detach-group-policy --group-name "$group" --policy-arn "$arn"; done
      aws_write iam delete-group --group-name "$group"
      ok "Deleted group $group"
    fi
  done
  delete_policy "arn:aws:iam::${ACCOUNT_ID}:policy/${VIEWER_POLICY}"
  delete_policy "arn:aws:iam::${ACCOUNT_ID}:policy/${OPERATOR_POLICY}"
}

parse_common_flags "$@"
set -- ${REST_ARGS[@]+"${REST_ARGS[@]}"}
NEW_KEY=0
ARGS=()
for arg in "$@"; do
  case "$arg" in
    --new-key) NEW_KEY=1 ;;
    -h|--help) usage ;;
    -*) warn "unknown option $arg"; usage 1 ;;
    *) ARGS+=("$arg") ;;
  esac
done
set -- ${ARGS[@]+"${ARGS[@]}"}
command="${1:-}"
shift || true

case "$command" in
  list) preflight; list ;;
  grant) preflight; grant "${1:-}" "${2:-viewer}" "$NEW_KEY" ;;
  revoke) preflight; revoke "${1:-}" ;;
  remove-all) preflight; remove_all ;;
  *) usage 1 ;;
esac
