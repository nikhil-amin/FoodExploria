#!/usr/bin/env bash
# Builds FoodExploria's AWS setup, or fills in whatever part of it is missing. Safe to run again:
# anything that already exists is checked and left in place.
#
#   ./setup.sh --dry-run                       show what it would do, change nothing
#   ./setup.sh                                 build or check everything
#   ./setup.sh --from-snapshot NAME            bring the server back from a snapshot teardown.sh made
#   ./setup.sh --fresh                         make a new, empty server even if snapshots exist
#   ./setup.sh --new-app-key                   also make a new access key for the app's IAM user
#   ./setup.sh --github                        also set the deploy variables and DEPLOY_KNOWN_HOSTS with gh
#   ./setup.sh --yes                           don't ask before creating the server (it costs money)
#
# With CLOUDFLARE_API_TOKEN set (Zone > DNS > Edit for your domain), it also points the site's
# A record at the server. Without it, it tells you what to change in Cloudflare.
#
# What it makes, in the project's Region:
#   S3 bucket      dish photos (public, dishes/) and database backups (private, deleted after 30 days)
#   IAM user       the app's own user, allowed only to write those two folders
#   Lightsail      Ubuntu 24.04 server, 2 GB, ports 22/80/443, a static IP, tag app=foodexploria
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

FROM_SNAPSHOT=""
FRESH=0
NEW_APP_KEY=0
GITHUB=0
CREATED_SERVER=""   # "fresh" or "snapshot" when this run made the server
SERVER_IP=""

usage() { sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

parse_common_flags "$@"
set -- ${REST_ARGS[@]+"${REST_ARGS[@]}"}
while (($#)); do
  case "$1" in
    --from-snapshot) [[ $# -ge 2 ]] || die "--from-snapshot needs a snapshot name"; FROM_SNAPSHOT="$2"; shift ;;
    --fresh) FRESH=1 ;;
    --new-app-key) NEW_APP_KEY=1 ;;
    --github) GITHUB=1 ;;
    -h|--help) usage ;;
    *) warn "unknown option $1"; usage 1 ;;
  esac
  shift
done
[[ -n "$FROM_SNAPSHOT" && "$FRESH" == 1 ]] && die "pick either --from-snapshot or --fresh, not both"

ensure_bucket() {
  step "S3 bucket $BUCKET"
  local err
  if err="$(awscli s3api head-bucket --bucket "$BUCKET" 2>&1 >/dev/null)"; then
    ok "Already exists"
  elif grep -qE '403|Forbidden' <<<"$err"; then
    die "the bucket name $BUCKET is already used by another AWS account (bucket names are shared by
everyone on AWS). Pick another, for example BUCKET=${APP}-<your name>, in settings.env."
  elif ! grep -qE '404|Not Found|NotFound' <<<"$err"; then
    die "couldn't check the bucket: $err"
  else
    aws_write s3api create-bucket --bucket "$BUCKET" \
      --create-bucket-configuration "LocationConstraint=$REGION" >/dev/null
    aws_write s3api put-bucket-tagging --bucket "$BUCKET" --tagging "TagSet=[{Key=app,Value=$APP}]"
    ok "Created"
  fi
  # These settings are written every run, so the bucket always matches the files in deploy/aws.
  aws_write s3api put-bucket-ownership-controls --bucket "$BUCKET" \
    --ownership-controls 'Rules=[{ObjectOwnership=BucketOwnerEnforced}]'
  # ACLs stay blocked; the bucket policy may be public because it only opens dishes/.
  aws_write s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration \
    BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false
  aws_write s3api put-bucket-encryption --bucket "$BUCKET" --server-side-encryption-configuration \
    '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
  aws_write s3api put-bucket-policy --bucket "$BUCKET" \
    --policy "$(render "$POLICY_DIR/bucket-policy.json" | jq -c .)"
  aws_write s3api put-bucket-lifecycle-configuration --bucket "$BUCKET" \
    --lifecycle-configuration "$(jq -c . "$POLICY_DIR/backups-lifecycle.json")"
  ok "Public read for dishes/ only, backups/ deleted after 30 days, encrypted at rest"
}

ensure_app_user() {
  step "IAM user $APP_USER for the app"
  local arn keys json
  arn="$(ensure_policy "$APP_POLICY" "$POLICY_DIR/app-user-policy.json" \
    "Lets the FoodExploria app write dish photos and database backups")"
  if exists iam get-user --user-name "$APP_USER"; then
    ok "Already exists"
  else
    aws_write iam create-user --user-name "$APP_USER" --tags "Key=app,Value=$APP" >/dev/null
    ok "Created (no console password, keys only)"
  fi
  aws_write iam attach-user-policy --user-name "$APP_USER" --policy-arn "$arn"

  keys=0
  if exists iam get-user --user-name "$APP_USER"; then
    keys="$(aws_read iam list-access-keys --user-name "$APP_USER" | jq '.AccessKeyMetadata | length')"
  fi
  if (( NEW_APP_KEY )); then
    (( keys < 2 )) || die "$APP_USER already has 2 access keys, the most AWS allows. Delete the old one first:
  aws iam list-access-keys --user-name $APP_USER
  aws iam delete-access-key --user-name $APP_USER --access-key-id <old key id>"
    if (( DRY_RUN )); then
      aws_write iam create-access-key --user-name "$APP_USER"
    else
      json="$(awscli iam create-access-key --user-name "$APP_USER")"
      save_access_key "$APP_USER" "$json"
      note "Put the two values in AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY in ~/foodexploria/.env on the"
      note "server and restart the app. Then delete this file, and the app's older key if it had one."
    fi
  elif (( keys == 0 )); then
    note "The app has no access key yet. Run again with --new-app-key to make one."
  else
    ok "Has $keys access key(s); left as they are"
  fi
}

ensure_server() {
  step "Lightsail server $INSTANCE"
  if exists lightsail get-instance --instance-name "$INSTANCE"; then
    ok "Already exists, $(aws_read lightsail get-instance-state --instance-name "$INSTANCE" | jq -r .state.name)"
    return 0
  fi

  local snapshots bundle price
  snapshots="$(aws_read lightsail get-instance-snapshots | jq -r --arg i "$INSTANCE" \
    '.instanceSnapshots | map(select(.fromInstanceName == $i and .state == "available"))
     | sort_by(.createdAt) | reverse | .[] | "\(.name)  (\(.sizeInGb) GB, made \(.createdAt))"')"
  if [[ -n "$FROM_SNAPSHOT" ]]; then
    exists lightsail get-instance-snapshot --instance-snapshot-name "$FROM_SNAPSHOT" \
      || die "there's no snapshot called $FROM_SNAPSHOT. Snapshots of $INSTANCE:
${snapshots:-  (none)}"
  elif [[ -n "$snapshots" && "$FRESH" == 0 ]]; then
    say "There's no server, but there are snapshots of it, newest first:"
    # shellcheck disable=SC2001  # indents every line
    sed 's/^/  /' <<<"$snapshots"
    die "run again with --from-snapshot <name> to bring the server and its data back,
or with --fresh to start with an empty server."
  fi

  bundle="$(aws_read lightsail get-bundles | jq -c --arg b "$BUNDLE" '.bundles[] | select(.bundleId == $b)')"
  [[ -n "$bundle" ]] || die "Lightsail has no plan called $BUNDLE in $REGION. See: aws lightsail get-bundles"
  price="$(jq -r .price <<<"$bundle")"
  say "    Plan $BUNDLE: $(jq -r '"\(.ramSizeInGb) GB memory, \(.cpuCount) vCPUs, \(.diskSizeInGb) GB disk, \(.transferPerMonthInGb) GB transfer"' <<<"$bundle"), \$$price a month"
  if [[ -n "$FROM_SNAPSHOT" ]]; then
    say "    From snapshot $FROM_SNAPSHOT, so the database, .env and settings come back as they were."
  else
    say "    A new, empty Ubuntu 24.04 server."
  fi
  confirm "Create the server? It's billed at \$$price a month from now on." \
    || die "Stopped. Nothing else was changed after this point."

  if [[ -n "$FROM_SNAPSHOT" ]]; then
    aws_write lightsail create-instances-from-snapshot --instance-snapshot-name "$FROM_SNAPSHOT" \
      --instance-names "$INSTANCE" --availability-zone "$AZ" --bundle-id "$BUNDLE" \
      --ip-address-type dualstack --tags "key=app,value=$APP" >/dev/null
    CREATED_SERVER=snapshot
  else
    # No key pair named, so Lightsail uses the Region's default key, like the console does.
    aws_write lightsail create-instances --instance-names "$INSTANCE" --availability-zone "$AZ" \
      --blueprint-id "$BLUEPRINT" --bundle-id "$BUNDLE" --ip-address-type dualstack \
      --tags "key=app,value=$APP" >/dev/null
    CREATED_SERVER=fresh
  fi
  wait_for "Server state" .state.name running lightsail get-instance-state --instance-name "$INSTANCE"
}

ensure_ports() {
  step "Firewall: SSH 22, HTTP 80, HTTPS 443"
  # This replaces the whole list, so any other port you opened by hand is closed again.
  local ports
  ports="$(jq -nc '[22, 80, 443] | map({fromPort: ., toPort: ., protocol: "tcp", cidrs: ["0.0.0.0/0"], ipv6Cidrs: ["::/0"]})')"
  aws_write lightsail put-instance-public-ports --instance-name "$INSTANCE" --port-infos "$ports" >/dev/null
  ok "Open to everyone, everything else closed"
}

ensure_static_ip() {
  step "Static IP $STATIC_IP"
  local info attached
  if exists lightsail get-static-ip --static-ip-name "$STATIC_IP"; then
    info="$(aws_read lightsail get-static-ip --static-ip-name "$STATIC_IP")"
    attached="$(jq -r '.staticIp.attachedTo // ""' <<<"$info")"
    ok "Already exists: $(jq -r .staticIp.ipAddress <<<"$info")"
  else
    aws_write lightsail allocate-static-ip --static-ip-name "$STATIC_IP" >/dev/null
    attached=""
    ok "Allocated (free while it's attached to a server)"
  fi
  if [[ "$attached" != "$INSTANCE" ]]; then
    aws_write lightsail attach-static-ip --static-ip-name "$STATIC_IP" --instance-name "$INSTANCE" >/dev/null
    ok "Attached to $INSTANCE"
  fi
  if (( DRY_RUN )) && [[ -z "${info:-}" ]]; then
    SERVER_IP="<new static IP>"
  else
    SERVER_IP="$(aws_read lightsail get-static-ip --static-ip-name "$STATIC_IP" | jq -r .staticIp.ipAddress)"
  fi
  ok "Server address: $SERVER_IP"
}

# Cloudflare's API, with the token sent from a file descriptor so it never shows in the process list.
cloudflare() {
  local path="$1"; shift
  curl -fsS -H @<(printf 'Authorization: Bearer %s\n' "$CLOUDFLARE_API_TOKEN") \
    -H 'Content-Type: application/json' "$@" "https://api.cloudflare.com/client/v4/$path"
}

ensure_dns() {
  step "DNS: $DOMAIN -> $SERVER_IP"
  if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
    note "In Cloudflare, DNS for $DNS_ZONE: an A record named ${DOMAIN%%.*} with content $SERVER_IP,"
    note "proxy status DNS only (grey cloud). Or set CLOUDFLARE_API_TOKEN and run this again."
    return 0
  fi
  if (( DRY_RUN )) && [[ "$SERVER_IP" == "<"* ]]; then
    note "[dry run] would point the A record at the new address"; return 0
  fi
  local zone record id content body
  zone="$(cloudflare "zones?name=$DNS_ZONE" | jq -r '.result[0].id // empty')"
  [[ -n "$zone" ]] || die "Cloudflare has no zone $DNS_ZONE that this token can see"
  record="$(cloudflare "zones/$zone/dns_records?type=A&name=$DOMAIN" | jq -c '.result[0] // {}')"
  body="$(jq -nc --arg n "$DOMAIN" --arg ip "$SERVER_IP" \
    '{type:"A", name:$n, content:$ip, ttl:1, proxied:false, comment:"FoodExploria Lightsail server"}')"
  id="$(jq -r '.id // empty' <<<"$record")"
  content="$(jq -r '.content // empty' <<<"$record")"
  if [[ "$content" == "$SERVER_IP" ]]; then
    ok "Already points at $SERVER_IP"
  elif (( DRY_RUN )); then
    note "[dry run] would $([[ -n "$id" ]] && echo change || echo create) the A record (now: ${content:-none})"
  elif [[ -n "$id" ]]; then
    cloudflare "zones/$zone/dns_records/$id" -X PATCH --data "$body" >/dev/null
    ok "Changed from $content to $SERVER_IP"
  else
    cloudflare "zones/$zone/dns_records" -X POST --data "$body" >/dev/null
    ok "Created"
  fi
}

# The server's SSH host key, as AWS reports it, written as a known_hosts line for the deploy workflow.
known_hosts_line() {
  local key
  key="$(aws_read lightsail get-instance-access-details --instance-name "$INSTANCE" --protocol ssh 2>/dev/null \
    | jq -r '[.accessDetails.hostKeys[]? | select((.algorithm | ascii_downcase | test("ed25519"))
             or (.publicKey | startswith("ssh-ed25519")))][0].publicKey // empty')" || true
  if [[ -n "$key" ]]; then
    [[ "$key" == ssh-ed25519* ]] || key="ssh-ed25519 $key"
    printf '%s %s\n' "$SERVER_IP" "$(awk '{print $1" "$2}' <<<"$key")"
  else
    warn "AWS didn't return the host key yet, so this line comes from ssh-keyscan. Run again later to check it."
    ssh-keyscan -t ed25519 "$SERVER_IP" 2>/dev/null
  fi
}

ensure_github() {
  step "GitHub deploy settings for $GITHUB_REPO"
  if (( DRY_RUN )); then
    note "[dry run] DEPLOY_HOST=$SERVER_IP, DEPLOY_USER=ubuntu, APP_DOMAIN=$DOMAIN, DEPLOY_KNOWN_HOSTS from the server's host key"
    return 0
  fi
  local line
  line="$(known_hosts_line)"
  if (( GITHUB )); then
    command -v gh >/dev/null || die "--github needs the GitHub CLI (gh), signed in with: gh auth login"
    gh variable set DEPLOY_HOST --body "$SERVER_IP" --repo "$GITHUB_REPO"
    gh variable set DEPLOY_USER --body ubuntu --repo "$GITHUB_REPO"
    gh variable set APP_DOMAIN --body "$DOMAIN" --repo "$GITHUB_REPO"
    printf '%s\n' "$line" | gh secret set DEPLOY_KNOWN_HOSTS --repo "$GITHUB_REPO"
    ok "Set DEPLOY_HOST, DEPLOY_USER, APP_DOMAIN and DEPLOY_KNOWN_HOSTS"
  else
    note "In GitHub, Settings > Secrets and variables > Actions (or run again with --github):"
    note "  variable DEPLOY_HOST          $SERVER_IP"
    note "  variable DEPLOY_USER          ubuntu"
    note "  variable APP_DOMAIN           $DOMAIN"
    note "  secret   DEPLOY_KNOWN_HOSTS   $line"
  fi
}

next_steps() {
  step "What's left for you"
  case "$CREATED_SERVER" in
    fresh)
      say "  The server is new and empty. In order (details in deploy/README.md and infra/aws/README.md):"
      say "  1. Connect with SSH from the Lightsail console and run deploy/server-setup.sh."
      say "  2. Create ~/foodexploria/.env from deploy/.env.example: APP_DOMAIN=$DOMAIN, S3_BUCKET=$BUCKET,"
      say "     S3_REGION=$REGION and the app's key."
      say "  3. Add the deploy key's public half to ~/.ssh/authorized_keys and save the private half"
      say "     as the DEPLOY_SSH_KEY secret in GitHub."
      say "  4. Run the Deploy workflow from the Actions tab, then add the nightly backup to cron."
      say "  To bring back old data, restore a backup from s3://$BUCKET/backups/ (deploy/README.md)." ;;
    snapshot)
      say "  The server came back from the snapshot with its database, .env, deploy key and backup cron."
      say "  Once DNS and DEPLOY_HOST point at $SERVER_IP, the site works again; the app starts on boot."
      say "  Run the Deploy workflow once to be sure it's on the newest version." ;;
    *)
      say "  Nothing new was made on the server side, so nothing else is needed." ;;
  esac
  return 0
}

preflight
ensure_bucket
ensure_app_user
ensure_server
ensure_ports
ensure_static_ip
ensure_dns
ensure_github
next_steps
