#!/usr/bin/env bash
# Gets the Lightsail server ready to run the app, over SSH. setup.sh runs this for you at the end,
# so you only run it yourself to redo one of its steps, for example a new deploy key. Safe to run
# again: it looks at the server first and skips every step that's already done.
#
#   ./server.sh --dry-run            show what it would do on the server, change nothing
#   ./server.sh                      prepare the server, asking before each change
#   ./server.sh --new-deploy-key     replace the deploy key even if the server has one
#   ./server.sh --deploy             start the Deploy workflow at the end even if nothing changed
#   ./server.sh --no-github          don't use the GitHub CLI even if it's signed in
#   ./server.sh --yes                don't ask before each change
#
# It connects with a short-lived SSH key that Lightsail hands out, so there are no key files to keep, and:
#   1. installs Docker, swap and security updates (server/install.sh) if Docker isn't there yet
#   2. writes ~/foodexploria/.env if there isn't one: a new random database password made on the server,
#      a new access key for the app's IAM user, and the bucket, Region and domain. The key goes straight
#      to the server; it's never shown or saved on your computer.
#   3. makes a deploy key: its public half goes in the server's authorized_keys, its private half to
#      GitHub as DEPLOY_SSH_KEY, or to a private file in KEY_DIR if the GitHub CLI isn't signed in
#   4. adds the nightly database backup to cron (BACKUP_CRON, in the server's time, which is UTC)
#   5. starts the Deploy workflow if it changed anything and the GitHub CLI is signed in
#
# Writing .env needs ACME_EMAIL, the email Let's Encrypt sends certificate notices to. It asks you
# for it if it isn't in settings.env.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

DEPLOY=0
NEW_DEPLOY_KEY=0
FROM_SETUP=0
CHANGED=0
SSH_BIN="${SSH_BIN:-ssh}"

usage() { sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

parse_common_flags "$@"
set -- ${REST_ARGS[@]+"${REST_ARGS[@]}"}
while (($#)); do
  case "$1" in
    --deploy) DEPLOY=1 ;;
    --from-setup) FROM_SETUP=1 ;;
    --new-deploy-key) NEW_DEPLOY_KEY=1 ;;
    -h|--help) usage ;;
    *) warn "unknown option $1"; usage 1 ;;
  esac
  shift
done

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
SSH_OPTS=()
TARGET=""

remote() { "$SSH_BIN" "${SSH_OPTS[@]}" "$TARGET" "$@"; }

# Lightsail hands out a key and certificate that work for a few minutes, plus the server's host keys.
connect() {
  step "Connecting to $INSTANCE"
  command -v "$SSH_BIN" >/dev/null || die "ssh isn't installed"
  exists lightsail get-instance --instance-name "$INSTANCE" \
    || die "there's no server called $INSTANCE. Make it first with ./setup.sh"
  local st details ip user
  st="$(aws_read lightsail get-instance-state --instance-name "$INSTANCE" | jq -r .state.name)"
  [[ "$st" == running ]] || die "$INSTANCE is $st. Start it in the Lightsail console, then run this again."
  details="$(aws_read lightsail get-instance-access-details --instance-name "$INSTANCE" --protocol ssh)"
  ip="$(jq -r '.accessDetails.ipAddress // empty' <<<"$details")"
  user="$(jq -r '.accessDetails.username // empty' <<<"$details")"
  [[ -n "$ip" && -n "$user" ]] || die "Lightsail didn't return SSH details for $INSTANCE"
  ( umask 077
    jq -r .accessDetails.privateKey <<<"$details" > "$WORK/id"
    jq -r .accessDetails.certKey <<<"$details" > "$WORK/id-cert.pub"
    jq -r --arg ip "$ip" '.accessDetails.hostKeys[]? | select(.publicKey != null)
      | if (.publicKey | test(" ")) then "\($ip) \(.publicKey)" else "\($ip) \(.algorithm) \(.publicKey)" end' \
      <<<"$details" > "$WORK/known_hosts" )
  if [[ ! -s "$WORK/known_hosts" ]]; then
    warn "AWS didn't return the server's host key, so it comes from ssh-keyscan instead"
    ssh-keyscan -t ed25519 "$ip" > "$WORK/known_hosts" 2>/dev/null || die "couldn't reach $ip on port 22"
  fi
  SSH_OPTS=(-i "$WORK/id" -o "CertificateFile=$WORK/id-cert.pub" -o IdentitiesOnly=yes
    -o "UserKnownHostsFile=$WORK/known_hosts" -o StrictHostKeyChecking=yes -o BatchMode=yes
    -o ConnectTimeout=20 -o LogLevel=ERROR)
  TARGET="$user@$ip"
  ok "Connected as $TARGET"
}

# One read-only look at the server, as key=value lines.
declare -A HAS=()
# shellcheck disable=SC2016  # runs on the server, where $HOME expands
PROBE='# probe: read-only
command -v docker >/dev/null && echo docker=yes || echo docker=no
[ -e "$HOME/foodexploria/.env" ] && echo env=yes || echo env=no
grep -qs " APPNAME-deploy$" "$HOME/.ssh/authorized_keys" && echo deploykey=yes || echo deploykey=no
crontab -l 2>/dev/null | grep -q backup-db.sh && echo cron=yes || echo cron=no'
probe() {
  local out="" key value i
  # A server that has just started can take a minute before SSH answers.
  for ((i = 0; i < 12; i++)); do
    out="$(remote 'bash -s' <<<"${PROBE//APPNAME/$APP}" 2>"$WORK/ssh.err")" && break
    out=""; (( i < 11 )) && sleep 10
  done
  [[ -n "$out" ]] || die "couldn't connect to the server over SSH: $(cat "$WORK/ssh.err")"
  while IFS='=' read -r key value; do [[ -n "$key" ]] && HAS[$key]="$value"; done <<<"$out"
  [[ -n "${HAS[docker]:-}" ]] || die "couldn't read the server's state over SSH"
}

install_docker() {
  step "Docker, swap and security updates"
  if [[ "${HAS[docker]}" == yes ]]; then ok "Docker is already installed"; return 0; fi
  if (( DRY_RUN )); then note "[dry run] run server/install.sh on the server"; return 0; fi
  confirm "Install Docker, swap and security updates on $INSTANCE? It takes a few minutes." || { note "Skipped"; return 0; }
  remote 'bash -s' < "$SCRIPT_DIR/server/install.sh"
  CHANGED=1
  ok "Done"
}

# Let's Encrypt emails this address about the site's certificate. Asked once if settings.env lacks it.
ask_acme_email() {
  [[ -n "${ACME_EMAIL:-}" ]] && return 0
  if (( DRY_RUN )); then ACME_EMAIL="(you'll be asked for it)"; return 0; fi
  [[ -t 0 ]] || die "set ACME_EMAIL in settings.env, the email Let's Encrypt sends certificate notices to"
  read -r -p "    Your email, for Let's Encrypt's certificate notices: " ACME_EMAIL
  [[ "$ACME_EMAIL" == *@*.* ]] || die "that doesn't look like an email address"
  note "Tip: put ACME_EMAIL=$ACME_EMAIL in settings.env so you aren't asked again."
}

write_env() {
  step "The app's .env file on the server"
  if [[ "${HAS[env]}" == yes ]]; then ok "Already there; left as it is"; return 0; fi
  ask_acme_email
  exists iam get-user --user-name "$APP_USER" || die "there's no IAM user $APP_USER. Run ./setup.sh first."
  local keys
  keys="$(aws_read iam list-access-keys --user-name "$APP_USER" | jq '.AccessKeyMetadata | length')"
  (( keys < 2 )) || die "$APP_USER already has 2 access keys, the most AWS allows. Delete the unused one first:
  aws iam list-access-keys --user-name $APP_USER
  aws iam delete-access-key --user-name $APP_USER --access-key-id <old key id>"
  if (( DRY_RUN )); then
    aws_write iam create-access-key --user-name "$APP_USER"
    note "[dry run] write .env with that key, a new database password, $BUCKET, $REGION and $DOMAIN"
    return 0
  fi
  confirm "Write .env with a new database password and a new access key for $APP_USER?" \
    || { note "Skipped"; return 0; }
  local json key_id
  json="$(awscli iam create-access-key --user-name "$APP_USER")"
  key_id="$(jq -r .AccessKey.AccessKeyId <<<"$json")"
  # The database password is made on the server; the access key goes over SSH and nowhere else.
  # shellcheck disable=SC2016  # the quoted command runs on the server
  if ! {
      printf '# Written by deploy/server.sh on %s. Never commit this file.\n' "$(date +%Y-%m-%d)"
      printf 'APP_DOMAIN=%s\nACME_EMAIL=%s\n' "$DOMAIN" "$ACME_EMAIL"
      printf 'S3_BUCKET=%s\nS3_REGION=%s\n' "$BUCKET" "$REGION"
      jq -r '"AWS_ACCESS_KEY_ID=\(.AccessKey.AccessKeyId)\nAWS_SECRET_ACCESS_KEY=\(.AccessKey.SecretAccessKey)"' <<<"$json"
      printf 'SUPPORT_EMAIL=%s\nSUPPORT_PHONE=%s\n' "$SUPPORT_EMAIL" "$SUPPORT_PHONE"
      printf 'IMAGE_REGISTRY=%s\nIMAGE_TAG=latest\n' "$IMAGE_REGISTRY"
    } | remote 'set -e; umask 077; mkdir -p ~/foodexploria; f=~/foodexploria/.env
         if [ -e "$f" ]; then echo ".env appeared meanwhile; left it alone" >&2; exit 3; fi
         { cat; printf "DB_PASSWORD=%s\n" "$(openssl rand -hex 32)"; } > "$f.new" && mv "$f.new" "$f"'; then
    awscli iam delete-access-key --user-name "$APP_USER" --access-key-id "$key_id" >/dev/null || true
    die "couldn't write .env on the server, so the new access key was deleted again"
  fi
  unset json
  CHANGED=1
  ok "Written, readable only by the server's user. The app's new key ends in ${key_id: -4}."
}

deploy_key() {
  step "Deploy key for GitHub Actions"
  if [[ "${HAS[deploykey]}" == yes ]] && (( !NEW_DEPLOY_KEY )); then
    ok "The server already has one (run with --new-deploy-key to replace it)"
    return 0
  fi
  if (( DRY_RUN )); then
    note "[dry run] make a key, add its public half to authorized_keys and save the private half$( ((GITHUB)) && echo " as DEPLOY_SSH_KEY in $GITHUB_REPO")"
    return 0
  fi
  if (( GITHUB )); then
    confirm "Make a new deploy key? It replaces DEPLOY_SSH_KEY in $GITHUB_REPO." || { note "Skipped"; return 0; }
  else
    confirm "Make a new deploy key? You save its private half as DEPLOY_SSH_KEY in GitHub yourself." \
      || { note "Skipped"; return 0; }
  fi
  ssh-keygen -q -t ed25519 -N "" -C "${APP}-deploy" -f "$WORK/deploy"
  # Replaces an older key with the same comment, keeps every other key.
  remote "set -e; umask 077; mkdir -p ~/.ssh; touch ~/.ssh/authorized_keys
    { grep -v ' ${APP}-deploy\$' ~/.ssh/authorized_keys || true; cat; } > ~/.ssh/authorized_keys.new
    mv ~/.ssh/authorized_keys.new ~/.ssh/authorized_keys" < "$WORK/deploy.pub"
  CHANGED=1
  ok "Public half added to the server's authorized_keys"
  if (( GITHUB )); then
    "$GH_BIN" secret set DEPLOY_SSH_KEY --repo "$GITHUB_REPO" < "$WORK/deploy"
    ok "Private half saved in GitHub as DEPLOY_SSH_KEY (and nowhere else)"
  else
    local file
    file="$(private_file "${APP}-deploy-key-$(date +%Y%m%d-%H%M%S)")"
    ( umask 077; cp "$WORK/deploy" "$file" )
    ok "Private half saved to $file (only you can read it)"
    note "Paste it into GitHub as the DEPLOY_SSH_KEY secret (Settings > Secrets and variables > Actions),"
    note "then delete the file."
  fi
}

backup_cron() {
  step "Nightly database backup"
  if [[ "${HAS[cron]}" == yes ]]; then ok "Already in cron"; return 0; fi
  local line="$BACKUP_CRON \$HOME/foodexploria/backup-db.sh >> \$HOME/backups/backup.log 2>&1"
  if (( DRY_RUN )); then note "[dry run] add to cron: $line"; return 0; fi
  confirm "Add the backup to cron ($BACKUP_CRON, server time UTC)?" || { note "Skipped"; return 0; }
  printf '%s\n' "$line" | remote '{ crontab -l 2>/dev/null || true; cat; } | crontab -'
  CHANGED=1
  ok "Added: $line"
}

# The app goes on the server through the Deploy workflow, the same way every merge to master does.
start_deploy() {
  (( DEPLOY || CHANGED || DRY_RUN )) || return 0
  (( GITHUB )) || return 0
  step "Deploy"
  if (( DRY_RUN )); then note "[dry run] if anything above changed: gh workflow run deploy.yml --repo $GITHUB_REPO"; return 0; fi
  confirm "Start the Deploy workflow in $GITHUB_REPO now?" || { note "Skipped"; return 0; }
  "$GH_BIN" workflow run deploy.yml --repo "$GITHUB_REPO" </dev/null
  ok "Started. Follow it in the Actions tab, or with: gh run watch --repo $GITHUB_REPO"
}

if (( FROM_SETUP )); then preflight quiet; else preflight; fi
connect
probe
install_docker
write_env
deploy_key
backup_cron
start_deploy

(( DRY_RUN )) && exit 0
step "What's left for you"
if (( GITHUB )); then
  say "  Nothing on the server or in GitHub. Once the Deploy workflow finishes and the DNS record"
  say "  points at the server, the site is at https://$DOMAIN"
else
  say "  1. Save the deploy key in GitHub as DEPLOY_SSH_KEY, if this run made one (its file is named above)."
  say "  2. Run the Deploy workflow from the Actions tab in $GITHUB_REPO."
fi
