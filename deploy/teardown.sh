#!/usr/bin/env bash
# Takes FoodExploria's AWS setup down to save money, or removes all of it.
#
#   ./teardown.sh --dry-run        show what it would do, change nothing
#   ./teardown.sh                  pause: stop the server, snapshot it, delete it, release the static IP
#   ./teardown.sh --everything     pause, then also offer to delete the snapshots, the S3 bucket (photos
#                                  and backups), the app's IAM user and everyone's access
#   ./teardown.sh --no-snapshot    delete the server without a snapshot (asks you to type its name)
#   ./teardown.sh --no-github      don't clear DEPLOY_HOST in GitHub even if the GitHub CLI is signed in
#   ./teardown.sh --yes            don't ask the plain yes/no questions (deleting data still needs typing)
#
# Why delete and not just stop: Lightsail bills a stopped server the same as a running one, and an
# unattached static IP costs extra. A snapshot costs about $0.05 per GB a month, and running setup.sh
# again brings the server back from it with its data. The new server gets a new IP address.
#
# With CLOUDFLARE_API_TOKEN set, it also deletes the site's A record, so the name doesn't point at an
# address AWS may give to someone else. Without it, it reminds you to delete the record yourself.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

EVERYTHING=0
SNAPSHOT=1
SNAPSHOT_NAME=""

usage() { sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

parse_common_flags "$@"
set -- ${REST_ARGS[@]+"${REST_ARGS[@]}"}
while (($#)); do
  case "$1" in
    --everything) EVERYTHING=1 ;;
    --no-snapshot) SNAPSHOT=0 ;;
    -h|--help) usage ;;
    *) warn "unknown option $1"; usage 1 ;;
  esac
  shift
done

server_down() {
  step "Lightsail server $INSTANCE"
  if ! exists lightsail get-instance --instance-name "$INSTANCE"; then
    ok "There's no server; nothing to delete"
    return 0
  fi
  if (( SNAPSHOT )); then
    # Stop first, so the database is written to disk cleanly before the snapshot.
    if [[ "$(aws_read lightsail get-instance-state --instance-name "$INSTANCE" | jq -r .state.name)" != stopped ]]; then
      aws_write lightsail stop-instance --instance-name "$INSTANCE" >/dev/null
      wait_for "Server state" .state.name stopped lightsail get-instance-state --instance-name "$INSTANCE"
    fi
    SNAPSHOT_NAME="${INSTANCE}-$(date -u +%Y%m%d-%H%M)"
    aws_write lightsail create-instance-snapshot --instance-name "$INSTANCE" \
      --instance-snapshot-name "$SNAPSHOT_NAME" --tags "key=app,value=$APP" >/dev/null
    wait_for "Snapshot $SNAPSHOT_NAME" .instanceSnapshot.state available \
      lightsail get-instance-snapshot --instance-snapshot-name "$SNAPSHOT_NAME"
  else
    confirm_typed "$INSTANCE" "No snapshot: the server's database, .env and settings are deleted for good.
Only the nightly backups in s3://$BUCKET/backups/ (last 30 days) would be left." \
      || die "Stopped. The server is still there."
  fi
  aws_write lightsail delete-instance --instance-name "$INSTANCE" >/dev/null
  ok "Deleted the server"
}

static_ip_down() {
  step "Static IP $STATIC_IP"
  if ! exists lightsail get-static-ip --static-ip-name "$STATIC_IP"; then
    ok "Already released"
    return 0
  fi
  if [[ "$(aws_read lightsail get-static-ip --static-ip-name "$STATIC_IP" | jq -r .staticIp.isAttached)" == true ]] \
      && (( ! DRY_RUN )); then
    aws_write lightsail detach-static-ip --static-ip-name "$STATIC_IP" >/dev/null
  fi
  aws_write lightsail release-static-ip --static-ip-name "$STATIC_IP" >/dev/null
  ok "Released (an unattached static IP is billed, so it doesn't stay around)"
}

cloudflare() {
  local path="$1"; shift
  curl -fsS -H @<(printf 'Authorization: Bearer %s\n' "$CLOUDFLARE_API_TOKEN") \
    -H 'Content-Type: application/json' "$@" "https://api.cloudflare.com/client/v4/$path"
}

dns_down() {
  step "DNS record $DOMAIN"
  if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
    note "Delete the A record ${DOMAIN%%.*} in Cloudflare (DNS for $DNS_ZONE). The old address goes back"
    note "to AWS, and the name shouldn't point at whoever gets it next."
    return 0
  fi
  local zone id
  zone="$(cloudflare "zones?name=$DNS_ZONE" | jq -r '.result[0].id // empty')"
  [[ -n "$zone" ]] || { warn "Cloudflare has no zone $DNS_ZONE that this token can see"; return 0; }
  id="$(cloudflare "zones/$zone/dns_records?type=A&name=$DOMAIN" | jq -r '.result[0].id // empty')"
  if [[ -z "$id" ]]; then ok "No A record; nothing to delete"
  elif (( DRY_RUN )); then note "[dry run] would delete the A record"
  else cloudflare "zones/$zone/dns_records/$id" -X DELETE >/dev/null; ok "Deleted the A record"; fi
}

github_down() {
  step "GitHub deploys"
  if (( !GITHUB )); then
    note "The GitHub CLI isn't signed in here, so delete the DEPLOY_HOST variable in $GITHUB_REPO yourself"
    note "(Settings > Secrets and variables > Actions > Variables). Deploys skip while it's gone."
    return 0
  fi
  if (( DRY_RUN )); then note "[dry run] would delete the DEPLOY_HOST variable"; return 0; fi
  "$GH_BIN" variable delete DEPLOY_HOST --repo "$GITHUB_REPO" </dev/null || true
  ok "Cleared DEPLOY_HOST, so the Deploy workflow skips until setup.sh sets it again"
}

snapshots_down() {
  step "Server snapshots"
  local names
  names="$(aws_read lightsail get-instance-snapshots | jq -r --arg i "$INSTANCE" \
    '.instanceSnapshots[] | select(.fromInstanceName == $i) | .name')"
  if (( DRY_RUN )) && [[ -n "$SNAPSHOT_NAME" ]]; then names="$(printf '%s\n%s' "$SNAPSHOT_NAME" "$names")"; fi
  names="$(grep -v '^$' <<<"$names" || true)"
  [[ -n "$names" ]] || { ok "None"; return 0; }
  # shellcheck disable=SC2001  # indents every line
  sed 's/^/    /' <<<"$names"
  if confirm_typed "$INSTANCE" "Deleting these snapshots means the server can't be brought back as it was."; then
    for name in $names; do
      aws_write lightsail delete-instance-snapshot --instance-snapshot-name "$name" >/dev/null
      ok "Deleted $name"
    done
  else
    note "Kept. Each costs about \$0.05 per GB a month."
  fi
}

bucket_down() {
  step "S3 bucket $BUCKET"
  exists s3api head-bucket --bucket "$BUCKET" || { ok "Already gone"; return 0; }
  confirm_typed "$BUCKET" "This permanently deletes every dish photo and every database backup." \
    || { note "Kept the bucket."; return 0; }
  local versioning batch
  versioning="$(aws_read s3api get-bucket-versioning --bucket "$BUCKET" | jq -r '.Status // "Off"')"
  if [[ "$versioning" == Off ]]; then
    aws_write s3 rm "s3://$BUCKET" --recursive --only-show-errors
  else
    # A versioned bucket keeps old copies, and those have to go too before the bucket can be deleted.
    while :; do
      batch="$(aws_read s3api list-object-versions --bucket "$BUCKET" --max-items 1000 \
        | jq -c '{Objects: [((.Versions // [])[], (.DeleteMarkers // [])[]) | {Key, VersionId}], Quiet: true}')"
      [[ "$(jq '.Objects | length' <<<"$batch")" != 0 ]] || break
      aws_write s3api delete-objects --bucket "$BUCKET" --delete "$batch" >/dev/null
      (( ! DRY_RUN )) || break
    done
  fi
  aws_write s3api delete-bucket --bucket "$BUCKET"
  ok "Deleted the bucket and everything in it"
}

app_user_down() {
  step "The app's IAM user $APP_USER"
  if confirm_typed "$APP_USER" "This deletes the app's user and its keys. A server still running would stop saving photos."; then
    delete_user "$APP_USER"
    delete_policy "arn:aws:iam::${ACCOUNT_ID}:policy/${APP_POLICY}"
  else
    note "Kept."
  fi
}

preflight
say
if (( EVERYTHING )); then
  say "This takes FoodExploria off AWS. The site goes offline. You'll be asked before each thing that"
  say "deletes data for good: snapshots, the bucket and the app's user."
else
  say "This pauses FoodExploria to save money: the site goes offline until you run setup.sh"
  say "again. The bucket, the app's user and people's access stay as they are."
fi
confirm "Go ahead?" || die "Stopped. Nothing was changed."

server_down
static_ip_down
dns_down
github_down
if (( EVERYTHING )); then
  snapshots_down
  bucket_down
  app_user_down
  step "People's access"
  "$SCRIPT_DIR/access.sh" remove-all "$( (( DRY_RUN )) && echo --dry-run || echo --yes )"
fi

step "Done"
if [[ -n "$SNAPSHOT_NAME" ]]; then
  say "  To bring it back with its data:  ./setup.sh   (it uses the newest snapshot, $SNAPSHOT_NAME)"
fi
say "  ./status.sh shows what's left and what it costs. The AWS project itself is closed in AWS"
say "  Settings > Projects, if you want that too."
