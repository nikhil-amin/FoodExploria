# shellcheck shell=bash disable=SC2034  # the settings here are used by the scripts that source it
# Shared settings and helpers for the scripts in deploy/. Not meant to be run on its own.
#
# Every setting below can be changed in two ways:
#   - a settings file: copy settings.example.env to settings.env and edit it (or point AWS_SETTINGS
#     at another file). Use this when you set the app up in your own AWS account.
#   - an environment variable for one run, which wins over the file, for example:
#       BUCKET=my-bucket ./setup.sh --dry-run
# The AWS CLI's own settings work too, for example AWS_PROFILE=foodexploria.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SETTING_NAMES=(APP REGION AZ BUCKET INSTANCE STATIC_IP BLUEPRINT BUNDLE APP_USER APP_POLICY
  DOMAIN DNS_ZONE GITHUB_REPO KEY_DIR EXPECTED_ACCOUNT ACME_EMAIL SUPPORT_EMAIL SUPPORT_PHONE
  BACKUP_CRON IMAGE_REGISTRY)

# Reads NAME=value lines for the names above. The file is read, never run, so it can't run commands.
load_settings() {
  local file="$1" line name value
  [[ -f "$file" ]] || return 0
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    [[ "$line" =~ ^[[:space:]]*(#|$) ]] && continue
    [[ "$line" =~ ^[[:space:]]*([A-Z_]+)[[:space:]]*=[[:space:]]*(.*)$ ]] \
      || { printf 'Warning: skipped a line in %s: %s\n' "$file" "$line" >&2; continue; }
    name="${BASH_REMATCH[1]}"; value="${BASH_REMATCH[2]}"
    value="${value%%[[:space:]]#*}"; value="${value%"${value##*[![:space:]]}"}"
    value="${value#[\"\']}"; value="${value%[\"\']}"
    [[ "$value" == "~"* ]] && value="$HOME${value:1}"
    if [[ " ${SETTING_NAMES[*]} " != *" $name "* ]]; then
      printf 'Warning: %s in %s isn'"'"'t a setting these scripts use\n' "$name" "$file" >&2; continue
    fi
    [[ -n "${!name+set}" ]] || printf -v "$name" '%s' "$value"   # an environment variable wins
  done < "$file"
}
SETTINGS_FILE="${AWS_SETTINGS:-$SCRIPT_DIR/settings.env}"
[[ -n "${AWS_SETTINGS:-}" && ! -f "$AWS_SETTINGS" ]] && { echo "Error: AWS_SETTINGS file $AWS_SETTINGS not found" >&2; exit 1; }
load_settings "$SETTINGS_FILE"

APP="${APP:-foodexploria}"                          # tag app=<this> goes on everything the scripts make
REGION="${REGION:-ap-southeast-2}"                  # your project's Region (Sydney)
AZ="${AZ:-${REGION}a}"                              # Lightsail availability zone
BUCKET="${BUCKET:-foodexploria-nikhil}"             # S3 bucket for dish photos and backups
INSTANCE="${INSTANCE:-foodexploria}"                # Lightsail server name
STATIC_IP="${STATIC_IP:-foodexploria-ip}"           # Lightsail static IP name
BLUEPRINT="${BLUEPRINT:-ubuntu_24_04}"              # Ubuntu 24.04 LTS
BUNDLE="${BUNDLE:-small_3_0}"                       # 2 GB memory, 2 vCPUs, 60 GB disk (setup.sh shows the price first)
APP_USER="${APP_USER:-foodexploria-app}"            # IAM user the app uses for S3
APP_POLICY="${APP_POLICY:-foodexploria-app-s3}"     # its policy (deploy/aws/app-user-policy.json)
DOMAIN="${DOMAIN:-foodexploria.nikhilamin.com}"     # the site's address
DNS_ZONE="${DNS_ZONE:-nikhilamin.com}"              # the Cloudflare zone that holds DOMAIN
GITHUB_REPO="${GITHUB_REPO:-nikhil-amin/FoodExploria}"
PEOPLE_PATH="/${APP}-people/"                       # IAM path for people you give access to
KEY_DIR="${KEY_DIR:-$HOME}"                         # where new access keys are saved (never inside the repo)
# Used by server.sh when it writes the server's .env:
ACME_EMAIL="${ACME_EMAIL:-}"                        # Let's Encrypt's certificate notices go here
SUPPORT_EMAIL="${SUPPORT_EMAIL:-support@foodexploria.example}"   # shown on the Contact Us page
SUPPORT_PHONE="${SUPPORT_PHONE:-+91 00000 00000}"
BACKUP_CRON="${BACKUP_CRON:-0 21 * * *}"            # nightly backup, server time (UTC): 21:00 is 2:30 AM in India
_owner="${GITHUB_REPO%%/*}"
IMAGE_REGISTRY="${IMAGE_REGISTRY:-ghcr.io/${_owner,,}}"   # where the Deploy workflow pushes the images

REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
POLICY_DIR="$SCRIPT_DIR/aws"

DRY_RUN=0
ASSUME_YES=0
NO_GITHUB=0
GITHUB=0                                            # 1 when the GitHub CLI is installed and signed in
GH_BIN="${GH_BIN:-gh}"
ACCOUNT_ID=""

if [[ -t 1 ]]; then BOLD=$'\e[1m'; DIM=$'\e[2m'; RED=$'\e[31m'; GREEN=$'\e[32m'; RESET=$'\e[0m'
else BOLD=""; DIM=""; RED=""; GREEN=""; RESET=""; fi

say()  { printf '%s\n' "$*"; }
step() { printf '\n%s==> %s%s\n' "$BOLD" "$*" "$RESET"; }
ok()   { printf '    %s%s%s\n' "$GREEN" "$*" "$RESET"; }
note() { printf '    %s\n' "$*"; }
warn() { printf '%sWarning:%s %s\n' "$RED" "$RESET" "$*" >&2; }
die()  { printf '%sError:%s %s\n' "$RED" "$RESET" "$*" >&2; exit 1; }

# The AWS CLI, always in the project's Region and with JSON output.
awscli() { "${AWS_BIN:-aws}" --region "$REGION" --output json "$@"; }

# Read-only calls always run, so a dry run still shows what exists today.
aws_read() { awscli "$@"; }

# Calls that change something only print in a dry run (to stderr, so captured output stays clean).
aws_write() {
  if (( DRY_RUN )); then
    printf '    %s[dry run] aws %s%s\n' "$DIM" "$*" "$RESET" >&2
    return 0
  fi
  awscli "$@"
}

# True when a read call fails because the thing does not exist (other errors stop the script).
exists() {
  local err
  if err="$(awscli "$@" 2>&1 >/dev/null)"; then return 0; fi
  if grep -qE 'NotFound|NoSuchEntity|DoesNotExist|does not exist|404' <<<"$err"; then return 1; fi
  die "aws $* failed: $err"
}

# Ask a yes/no question. --yes answers yes for you; a dry run answers yes because nothing changes.
confirm() {
  (( ASSUME_YES || DRY_RUN )) && return 0
  local answer
  read -r -p "$1 [y/N] " answer
  [[ "$answer" =~ ^[Yy]([Ee][Ss])?$ ]]
}

# For things that can't be undone: the person has to type the exact word. --yes does not skip this
# unless CONFIRM_DELETE is set to that same word, so a script can't delete data by accident.
confirm_typed() {
  local word="$1" prompt="$2" answer
  (( DRY_RUN )) && return 0
  if [[ "${CONFIRM_DELETE:-}" == "$word" ]]; then return 0; fi
  printf '%s%s%s\n' "$RED" "$prompt" "$RESET"
  read -r -p "Type ${word} to go ahead, anything else to skip: " answer
  [[ "$answer" == "$word" ]]
}

# Common flags. Scripts call this with their own arguments and get the rest back in REST_ARGS.
REST_ARGS=()
parse_common_flags() {
  REST_ARGS=()
  while (($#)); do
    case "$1" in
      --dry-run) DRY_RUN=1 ;;
      --yes|-y) ASSUME_YES=1 ;;
      --no-github) NO_GITHUB=1 ;;
      *) REST_ARGS+=("$1") ;;
    esac
    shift
  done
}

# Fill the placeholders in a policy file.
render() {
  sed -e "s/YOUR-BUCKET-NAME/$BUCKET/g" \
      -e "s/YOUR-ACCOUNT-ID/$ACCOUNT_ID/g" \
      -e "s/YOUR-REGION/$REGION/g" \
      -e "s/YOUR-APP-TAG/$APP/g" "$1"
}

# Checks the tools and shows which AWS account the script is about to change ("quiet" skips the
# summary, for a script that another one runs).
preflight() {
  local quiet="${1:-}"
  command -v "${AWS_BIN:-aws}" >/dev/null || die "the AWS CLI isn't installed. See deploy/README.md."
  command -v jq >/dev/null || die "jq isn't installed. See deploy/README.md."
  local who
  who="$(awscli sts get-caller-identity 2>&1)" || die "the AWS CLI isn't signed in. Run: aws login   (details in deploy/README.md)
$who"
  ACCOUNT_ID="$(jq -r .Account <<<"$who")"
  if [[ -n "${EXPECTED_ACCOUNT:-}" && "$EXPECTED_ACCOUNT" != "$ACCOUNT_ID" ]]; then
    die "this is account $ACCOUNT_ID, but EXPECTED_ACCOUNT is $EXPECTED_ACCOUNT. Pick the foodexploria project in 'aws login'."
  fi
  if (( !NO_GITHUB )) && command -v "$GH_BIN" >/dev/null && "$GH_BIN" auth status >/dev/null 2>&1 </dev/null; then
    GITHUB=1
  fi
  [[ -n "$quiet" ]] && return 0
  [[ -f "$SETTINGS_FILE" ]] && say "${BOLD}Settings:${RESET} $SETTINGS_FILE"
  say "${BOLD}AWS account:${RESET} $ACCOUNT_ID   ${BOLD}Region:${RESET} $REGION   ${BOLD}Signed in as:${RESET} $(jq -r .Arn <<<"$who")"
  if (( GITHUB )); then
    say "${BOLD}GitHub:${RESET} $GITHUB_REPO, through the GitHub CLI"
  else
    say "${BOLD}GitHub:${RESET} the GitHub CLI isn't signed in here, so GitHub settings are printed for you to add"
  fi
  (( DRY_RUN )) && say "${DIM}Dry run: nothing will be changed. Lines starting with [dry run] show what would happen.${RESET}"
  return 0
}

# A path for a new private file in KEY_DIR, refusing a KEY_DIR inside the repository.
private_file() {
  local dir
  dir="$(cd "$KEY_DIR" 2>/dev/null && pwd)" || die "KEY_DIR $KEY_DIR doesn't exist"
  case "$dir/" in "$REPO_ROOT"/*) die "KEY_DIR is inside the repository. Pick a folder outside it." ;; esac
  printf '%s/%s\n' "$dir" "$1"
}

# Makes a new access key for a user and writes it to a private file outside the repo, printing only the
# file's path. The folder is checked first, so a bad KEY_DIR never leaves a key nobody saved.
new_access_key() {
  local user="$1" json file
  file="$(private_file "${user}-access-key-$(date +%Y%m%d-%H%M%S).csv")"
  json="$(awscli iam create-access-key --user-name "$user")"
  ( umask 077
    printf 'User name,Access key ID,Secret access key\n' > "$file"
    jq -r '.AccessKey | [.UserName, .AccessKeyId, .SecretAccessKey] | @csv' <<<"$json" >> "$file" )
  ok "Saved the new key to $file (only you can read it). Never commit it or paste it in chat."
}

# Waits until a command's output (a jq filter on a read call) equals the wanted value.
wait_for() {
  local what="$1" filter="$2" want="$3"; shift 3
  (( DRY_RUN )) && return 0
  local got="" i
  for ((i = 0; i < 90; i++)); do
    got="$(aws_read "$@" 2>/dev/null | jq -r "$filter" || true)"
    [[ "$got" == "$want" ]] && { ok "$what: $want"; return 0; }
    sleep 10
  done
  die "gave up waiting for $what to be '$want' (last seen: '${got:-nothing}')"
}

# Makes sure a customer managed IAM policy exists with the content of a policy file, and prints its ARN.
# If the policy is already there with different content, it saves the file's content as the new version.
ensure_policy() {
  local name="$1" file="$2" description="$3" arn want have count oldest
  arn="arn:aws:iam::${ACCOUNT_ID}:policy/${name}"
  want="$(render "$file" | jq -S -c .)"
  if exists iam get-policy --policy-arn "$arn"; then
    have="$(aws_read iam get-policy-version --policy-arn "$arn" \
      --version-id "$(aws_read iam get-policy --policy-arn "$arn" | jq -r .Policy.DefaultVersionId)" \
      | jq -S -c '.PolicyVersion.Document | if type == "string" then fromjson else . end')"
    if [[ "$have" == "$want" ]]; then
      ok "Policy $name is up to date" >&2
    else
      count="$(aws_read iam list-policy-versions --policy-arn "$arn" | jq '.Versions | length')"
      if (( count >= 5 )); then   # IAM keeps at most 5 versions, so drop the oldest old one first
        oldest="$(aws_read iam list-policy-versions --policy-arn "$arn" \
          | jq -r '[.Versions[] | select(.IsDefaultVersion | not)] | sort_by(.CreateDate) | .[0].VersionId')"
        aws_write iam delete-policy-version --policy-arn "$arn" --version-id "$oldest" >/dev/null
      fi
      aws_write iam create-policy-version --policy-arn "$arn" --policy-document "$want" --set-as-default >/dev/null
      ok "Policy $name updated to match $(basename "$file")" >&2
    fi
  else
    aws_write iam create-policy --policy-name "$name" --description "$description" \
      --policy-document "$want" --tags "Key=app,Value=$APP" >/dev/null
    ok "Policy $name created" >&2
  fi
  printf '%s\n' "$arn"
}

# Deletes a customer managed policy: detaches it everywhere, deletes old versions, then the policy.
delete_policy() {
  local arn="$1" entities v name
  exists iam get-policy --policy-arn "$arn" || { note "Policy ${arn##*/} is already gone"; return 0; }
  entities="$(aws_read iam list-entities-for-policy --policy-arn "$arn")"
  for name in $(jq -r '.PolicyUsers[].UserName' <<<"$entities"); do
    aws_write iam detach-user-policy --user-name "$name" --policy-arn "$arn"; done
  for name in $(jq -r '.PolicyGroups[].GroupName' <<<"$entities"); do
    aws_write iam detach-group-policy --group-name "$name" --policy-arn "$arn"; done
  for name in $(jq -r '.PolicyRoles[].RoleName' <<<"$entities"); do
    aws_write iam detach-role-policy --role-name "$name" --policy-arn "$arn"; done
  for v in $(aws_read iam list-policy-versions --policy-arn "$arn" | jq -r '.Versions[] | select(.IsDefaultVersion | not) | .VersionId'); do
    aws_write iam delete-policy-version --policy-arn "$arn" --version-id "$v"; done
  aws_write iam delete-policy --policy-arn "$arn"
  ok "Deleted policy ${arn##*/}"
}

# Deletes an IAM user and everything that would stop the delete: keys, groups, policies, password.
# Access keys are deleted first, so the user's access ends at the start, not the end.
delete_user() {
  local user="$1" id name arn
  exists iam get-user --user-name "$user" || { note "User $user is already gone"; return 0; }
  for id in $(aws_read iam list-access-keys --user-name "$user" | jq -r '.AccessKeyMetadata[].AccessKeyId'); do
    aws_write iam delete-access-key --user-name "$user" --access-key-id "$id"
    ok "Deleted access key ending ${id: -4}"
  done
  if exists iam get-login-profile --user-name "$user"; then
    aws_write iam delete-login-profile --user-name "$user"; fi
  for id in $(aws_read iam list-ssh-public-keys --user-name "$user" | jq -r '.SSHPublicKeys[].SSHPublicKeyId'); do
    aws_write iam delete-ssh-public-key --user-name "$user" --ssh-public-key-id "$id"; done
  for id in $(aws_read iam list-service-specific-credentials --user-name "$user" | jq -r '.ServiceSpecificCredentials[].ServiceSpecificCredentialId'); do
    aws_write iam delete-service-specific-credential --user-name "$user" --service-specific-credential-id "$id"; done
  for id in $(aws_read iam list-signing-certificates --user-name "$user" | jq -r '.Certificates[].CertificateId'); do
    aws_write iam delete-signing-certificate --user-name "$user" --certificate-id "$id"; done
  for arn in $(aws_read iam list-mfa-devices --user-name "$user" | jq -r '.MFADevices[].SerialNumber'); do
    aws_write iam deactivate-mfa-device --user-name "$user" --serial-number "$arn"; done
  for name in $(aws_read iam list-groups-for-user --user-name "$user" | jq -r '.Groups[].GroupName'); do
    aws_write iam remove-user-from-group --user-name "$user" --group-name "$name"; done
  for arn in $(aws_read iam list-attached-user-policies --user-name "$user" | jq -r '.AttachedPolicies[].PolicyArn'); do
    aws_write iam detach-user-policy --user-name "$user" --policy-arn "$arn"; done
  for name in $(aws_read iam list-user-policies --user-name "$user" | jq -r '.PolicyNames[]'); do
    aws_write iam delete-user-policy --user-name "$user" --policy-name "$name"; done
  aws_write iam delete-user --user-name "$user"
  ok "Deleted IAM user $user"
}
