#!/usr/bin/env bash
# Tests the deploy scripts against a pretend AWS account, server and GitHub CLI (test/fake-*).
# Nothing reaches AWS, a server or GitHub.
#   bash deploy/test/run-tests.sh
# Needs bash, jq and python3; runs shellcheck too if it's installed. If the real AWS CLI is installed,
# it also checks that every command the scripts sent is one the CLI accepts (offline, see the end).
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPTS="$(cd "$HERE/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

export AWS_BIN="$HERE/fake-aws" FAKE_AWS_STATE="$WORK/state.json" FAKE_AWS_LOG="$WORK/calls.log"
export KEY_DIR="$WORK/keys" CLOUDFLARE_API_TOKEN=""
export SSH_BIN="$HERE/fake-ssh" FAKE_SSH_DIR="$WORK/server" FAKE_SSH_LOG="$WORK/ssh.log"
export GH_BIN="$HERE/fake-gh" FAKE_GH_LOG="$WORK/gh.log"
mkdir -p "$KEY_DIR"
chmod +x "$AWS_BIN" "$SSH_BIN" "$GH_BIN"

passed=0
pass() { passed=$((passed + 1)); printf '  ok  %s\n' "$*"; }
fail() { printf '  FAIL %s\n' "$*" >&2; exit 1; }
state() { jq -r "$1" "$FAKE_AWS_STATE"; }
calls() { wc -l < "$FAKE_AWS_LOG" | tr -d ' '; }
writes_since() { tail -n +"$(($1 + 1))" "$FAKE_AWS_LOG" \
  | grep -cE '"(create|put|attach|allocate|delete|release|detach|stop|add|remove|tag)-' || true; }
run() { "$@" > "$WORK/out.txt" 2>&1 || { cat "$WORK/out.txt" >&2; fail "$* exited with an error"; }; }
run_fails() { if "$@" > "$WORK/out.txt" 2>&1; then cat "$WORK/out.txt" >&2; fail "$* should have stopped"; fi; }
said() { grep -q -- "$1" "$WORK/out.txt" || { cat "$WORK/out.txt" >&2; fail "expected output: $1"; }; }

echo "shellcheck"
if command -v shellcheck >/dev/null; then
  (cd "$SCRIPTS" && shellcheck -x -s bash ./*.sh test/run-tests.sh) && pass "no warnings"
else
  echo "  (skipped, shellcheck isn't installed)"
fi

echo "setup.sh on an empty account"
before="$(calls 2>/dev/null || echo 0)"
run "$SCRIPTS/setup.sh" --dry-run
[[ ! -f "$FAKE_AWS_STATE" || "$(state '.buckets | length')" == 0 ]] || fail "dry run created a bucket"
[[ "$(writes_since "$before")" == 0 ]] || fail "dry run sent a write call"
[[ ! -s "$FAKE_GH_LOG" ]] || fail "dry run called GitHub"
said "\[dry run\] aws lightsail create-instances"
said "once the server exists, server.sh installs Docker"
pass "--dry-run changes nothing and shows the creates"

# No ACME_EMAIL and no terminal to ask on: it builds AWS, installs Docker, then stops before .env.
run_fails "$SCRIPTS/setup.sh" --yes
[[ "$(state '.buckets["foodexploria-nikhil"] != null')" == true ]] || fail "no bucket"
[[ "$(state '.users["foodexploria-app"].policies[0]')" == *":policy/foodexploria-app-s3" ]] || fail "app policy not attached"
[[ "$(state '.instances.foodexploria.state')" == running ]] || fail "server not running"
[[ "$(state '.instances.foodexploria.ports | join(",")')" == "22,80,443" ]] || fail "ports wrong"
[[ "$(state '.ips["foodexploria-ip"].attachedTo')" == foodexploria ]] || fail "static IP not attached"
pass "creates bucket, app user and policy, server, ports and attached static IP"
jq -e 'select(.args[:3] == ["secret","set","DEPLOY_KNOWN_HOSTS"] and (.stdin | contains("203.0.113.10 ssh-ed25519 AAAAC3NzaFAKEKEY")))' \
  "$FAKE_GH_LOG" >/dev/null || fail "DEPLOY_KNOWN_HOSTS not set from AWS's host key"
jq -e 'select(.args[:3] == ["variable","set","DEPLOY_HOST"])' "$FAKE_GH_LOG" >/dev/null || fail "DEPLOY_HOST not set"
pass "sets the GitHub deploy settings when the GitHub CLI is signed in"
[[ -e "$FAKE_SSH_DIR/docker" ]] || fail "install.sh didn't run"
said "set ACME_EMAIL"
[[ ! -e "$FAKE_SSH_DIR/env" ]] || fail "wrote .env without ACME_EMAIL"
[[ "$(state '.users["foodexploria-app"].keys | length')" == 0 ]] || fail "made an app key it didn't use"
pass "installs Docker, then stops before .env when ACME_EMAIL is missing and it can't ask"

export ACME_EMAIL=owner@example.com
before="$(calls)"; ssh_before="$(wc -l < "$FAKE_SSH_LOG")"
run "$SCRIPTS/server.sh" --dry-run
[[ "$(writes_since "$before")" == 0 ]] || fail "dry run sent a write call to AWS"
[[ "$(tail -n +"$((ssh_before + 1))" "$FAKE_SSH_LOG" | jq -s 'map(select(.stdin | contains("# probe") | not)) | length')" == 0 ]] \
  || fail "dry run ran more than the read-only check on the server"
said "\[dry run\] write .env"
pass "server.sh --dry-run only looks at the server"

before="$(calls)"
run "$SCRIPTS/setup.sh" --yes
[[ "$(grep -cE '"create-(bucket|user|instances|policy)"|"allocate-static-ip"' <(tail -n +"$((before + 1))" "$FAKE_AWS_LOG"))" == 0 ]] \
  || fail "second run created AWS resources again"
env_file="$FAKE_SSH_DIR/env"
for want in '^S3_BUCKET=foodexploria-nikhil$' '^ACME_EMAIL=owner@example.com$' '^AWS_SECRET_ACCESS_KEY=fake-secret' \
  '^# database password: made with openssl on the server$' '^IMAGE_REGISTRY=ghcr.io/nikhil-amin$' '^APP_DOMAIN=foodexploria.nikhilamin.com$'; do
  grep -q "$want" "$env_file" || { cat "$env_file" >&2; fail ".env has no line like $want"; }
done
[[ "$(state '.users["foodexploria-app"].keys | length')" == 1 ]] || fail "the app should have exactly one key"
! grep -q fake-secret "$WORK/out.txt" || fail "secret printed to the screen"
[[ -z "$(find "$KEY_DIR" -type f)" ]] || fail "saved something on this computer"
pass "running it again picks up where it stopped: .env with a new key, which goes only to the server"
grep -q ' foodexploria-deploy$' "$FAKE_SSH_DIR/authorized_keys" || fail "deploy key not in authorized_keys"
jq -e 'select(.args[:3] == ["secret","set","DEPLOY_SSH_KEY"] and (.stdin | contains("PRIVATE KEY")))' \
  "$FAKE_GH_LOG" >/dev/null || fail "DEPLOY_SSH_KEY not set in GitHub"
# shellcheck disable=SC2016  # a literal $HOME, as cron sees it
grep -q '^0 21 \* \* \* $HOME/foodexploria/backup-db.sh' "$FAKE_SSH_DIR/cron" || fail "no backup in cron"
[[ "$(jq -s 'map(select(.args[:3] == ["workflow","run","deploy.yml"])) | length' "$FAKE_GH_LOG")" == 1 ]] \
  || fail "deploy not started exactly once"
said "Nothing on the server or in GitHub"
pass "adds the deploy key (private half only to GitHub), the backup cron line, and starts the deploy"

before="$(calls)"; ssh_before="$(wc -l < "$FAKE_SSH_LOG")"; gh_before="$(wc -l < "$FAKE_GH_LOG")"
echo 'ssh-ed25519 AAAAOTHER someone-else' >> "$FAKE_SSH_DIR/authorized_keys"
run "$SCRIPTS/setup.sh" --yes
[[ "$(grep -cE '"create-(bucket|user|instances|policy|access-key)"|"allocate-static-ip"' <(tail -n +"$((before + 1))" "$FAKE_AWS_LOG"))" == 0 ]] \
  || fail "third run created something again"
[[ "$(wc -l < "$FAKE_SSH_LOG")" == "$((ssh_before + 1))" ]] || fail "changed the server on a third run"
! tail -n +"$((gh_before + 1))" "$FAKE_GH_LOG" | grep -q '"workflow"' || fail "started a deploy with nothing changed"
said "Already there; left as it is"
pass "running it again when everything is there changes nothing and doesn't deploy"

FAKE_GH_SIGNED_OUT=1 run "$SCRIPTS/server.sh" --yes --new-deploy-key
[[ "$(grep -c ' foodexploria-deploy$' "$FAKE_SSH_DIR/authorized_keys")" == 1 ]] || fail "old deploy key kept"
grep -q someone-else "$FAKE_SSH_DIR/authorized_keys" || fail "removed someone else's key"
deploy_file="$(ls "$KEY_DIR"/foodexploria-deploy-key-*)"
[[ "$(stat -c %a "$deploy_file")" == 600 ]] || fail "deploy key file isn't private"
said "Run the Deploy workflow from the Actions tab"
rm -f "$deploy_file"
pass "--new-deploy-key replaces only the deploy key; with GitHub signed out it saves a private file"

gh_before="$(wc -l < "$FAKE_GH_LOG")"
run "$SCRIPTS/setup.sh" --yes --no-github
said "variable DEPLOY_HOST"
[[ "$(wc -l < "$FAKE_GH_LOG")" == "$gh_before" ]] || fail "--no-github still called GitHub"
pass "--no-github prints the GitHub settings instead"

rm -f "$FAKE_SSH_DIR/env"
"$AWS_BIN" --region ap-southeast-2 --output json iam delete-access-key --user-name foodexploria-app --access-key-id "$(state '.users["foodexploria-app"].keys[0]')"
before="$(calls)"
FAKE_SSH_FAIL_ENV=1 run_fails "$SCRIPTS/server.sh" --yes
said "the new access key was deleted again"
[[ "$(state '.users["foodexploria-app"].keys | length')" == 0 ]] || fail "left an extra key behind"
grep -q '"delete-access-key"' <(tail -n +"$((before + 1))" "$FAKE_AWS_LOG") || fail "didn't delete the unused key"
pass "deletes the new key again if .env can't be written"
"$AWS_BIN" --region ap-southeast-2 --output json iam create-access-key --user-name foodexploria-app >/dev/null
"$AWS_BIN" --region ap-southeast-2 --output json iam create-access-key --user-name foodexploria-app >/dev/null
run_fails "$SCRIPTS/server.sh" --yes
said "already has 2 access keys"
pass "stops when the app user already has 2 keys"
"$AWS_BIN" --region ap-southeast-2 --output json iam delete-access-key --user-name foodexploria-app --access-key-id "$(state '.users["foodexploria-app"].keys[0]')"
run "$SCRIPTS/server.sh" --yes

echo "access.sh"
KEY_DIR="$SCRIPTS" run_fails "$SCRIPTS/access.sh" grant zoe --yes
said "KEY_DIR is inside the repository"
[[ "$(state '.users["foodexploria-zoe"].keys // [] | length')" == 0 ]] || fail "made a key it couldn't save"
run "$SCRIPTS/access.sh" revoke zoe --yes
pass "refuses to save a key inside the repository, before making one"

run "$SCRIPTS/access.sh" grant ravi --yes
[[ "$(state '.users["foodexploria-ravi"].groups | join(",")')" == foodexploria-viewers ]] || fail "ravi not a viewer"
[[ "$(state '.users["foodexploria-ravi"].path')" == /foodexploria-people/ ]] || fail "wrong path"
[[ "$(state '.groups["foodexploria-operators"].policies | length')" == 2 ]] || fail "operators should have 2 policies"
ls "$KEY_DIR"/foodexploria-ravi-access-key-*.csv >/dev/null || fail "no key file for ravi"
pass "grant makes a viewer with a key"

run "$SCRIPTS/access.sh" grant ravi operator --yes
[[ "$(state '.users["foodexploria-ravi"].groups | join(",")')" == foodexploria-operators ]] || fail "not moved to operators"
[[ "$(state '.users["foodexploria-ravi"].keys | length')" == 1 ]] || fail "should keep one key"
pass "grant again changes the level and keeps the key"

run "$SCRIPTS/access.sh" list
said "ravi: operator; key ending"
pass "list shows level and key"

run_fails "$SCRIPTS/access.sh" grant app --yes
run_fails "$SCRIPTS/access.sh" grant 'Bad Name' --yes
pass "refuses the app's name and bad names"

before="$(calls)"
run "$SCRIPTS/access.sh" revoke ravi --dry-run
[[ "$(writes_since "$before")" == 0 ]] || fail "dry-run revoke wrote"
run "$SCRIPTS/access.sh" revoke ravi --yes
[[ "$(state '.users["foodexploria-ravi"]')" == null ]] || fail "ravi still exists"
[[ "$(state '.users["foodexploria-app"] != null')" == true ]] || fail "app user touched"
pass "revoke deletes the person's user and key, and nothing else"

echo "teardown.sh and back"
run "$SCRIPTS/teardown.sh" --dry-run
[[ "$(state '.instances.foodexploria.state')" == running ]] || fail "dry run touched the server"
run "$SCRIPTS/teardown.sh" --yes
[[ "$(state '.instances | length')" == 0 ]] || fail "server still there"
[[ "$(state '.ips | length')" == 0 ]] || fail "static IP not released"
snap="$(state '.snapshots | keys[0]')"
[[ "$snap" == foodexploria-* ]] || fail "no snapshot"
grep -q '"stop-instance"' "$FAKE_AWS_LOG" || fail "didn't stop before the snapshot"
[[ "$(state '.buckets | length')" == 1 && "$(state '.users | length')" == 1 ]] || fail "pause removed the bucket or app user"
said "it uses the newest snapshot, $snap"
jq -e 'select(.args[:3] == ["variable","delete","DEPLOY_HOST"])' "$FAKE_GH_LOG" >/dev/null || fail "DEPLOY_HOST not cleared"
pass "pause stops, snapshots, deletes the server, releases the IP, clears DEPLOY_HOST, keeps data"

gh_before="$(wc -l < "$FAKE_GH_LOG")"
run "$SCRIPTS/setup.sh" --yes
[[ "$(state '.instances.foodexploria.from')" == "$snap" ]] || fail "not restored from the newest snapshot"
[[ "$(state '.ips["foodexploria-ip"].attachedTo')" == foodexploria ]] || fail "IP not attached after restore"
said "From snapshot $snap"
tail -n +"$((gh_before + 1))" "$FAKE_GH_LOG" | grep -q '"workflow"' || fail "no deploy after the restore"
pass "setup.sh brings it back from the newest snapshot, with a new static IP, and deploys"

run_fails "$SCRIPTS/setup.sh" --dry-run --from-snapshot no-such-snapshot --fresh
pass "--from-snapshot and --fresh can't be used together"

printf 'no\n' | run_fails "$SCRIPTS/teardown.sh" --yes --no-snapshot
[[ "$(state '.instances | length')" == 1 ]] || fail "deleted without the typed name"
pass "--no-snapshot needs the server's name typed"

echo "teardown.sh --everything"
run "$SCRIPTS/access.sh" grant mia --yes
printf 'foodexploria\nnope\nfoodexploria-app\n' > "$WORK/answers"
run "$SCRIPTS/teardown.sh" --yes --everything < "$WORK/answers"
[[ "$(state '.snapshots | length')" == 0 ]] || fail "snapshots kept"
[[ "$(state '.buckets | length')" == 1 ]] || fail "bucket deleted without typing its name"
[[ "$(state '.users | length')" == 0 && "$(state '.groups | length')" == 0 ]] || fail "users or groups left"
[[ "$(state '.policies | length')" == 0 ]] || fail "policies left"
pass "deletes only what was confirmed by typing; removes people, groups and policies"
printf 'foodexploria-nikhil\n' | run "$SCRIPTS/teardown.sh" --yes --everything
[[ "$(state '.buckets | length')" == 0 ]] || fail "bucket not deleted"
pass "bucket goes only after its name is typed, and is emptied first"

run "$SCRIPTS/status.sh"
said "No server called foodexploria"
pass "status works on an empty account"

echo "someone else's AWS account, from scratch, with a settings file"
export FAKE_AWS_STATE="$WORK/state2.json" FAKE_SSH_DIR="$WORK/server2"
printf 'BUCKET=taken-name\n' > "$WORK/settings.env"
AWS_SETTINGS="$WORK/settings.env" run_fails "$SCRIPTS/setup.sh" --yes
said "already used by another AWS account"
pass "a bucket name someone else owns stops with a clear message"
cat > "$WORK/settings.env" <<'SETTINGS'
# a friend's copy
REGION=eu-west-2
BUCKET="foodexploria-friend"   # their own name
INSTANCE=fe-server
STATIC_IP=fe-ip
DOMAIN=food.example.com
DNS_ZONE=example.com
SETTINGS
AWS_SETTINGS="$WORK/settings.env" run "$SCRIPTS/setup.sh" --yes
said "Region: eu-west-2"
[[ "$(state '.buckets | keys | join(",")')" == foodexploria-friend ]] || fail "wrong bucket"
[[ "$(state '.instances["fe-server"].state')" == running ]] || fail "server not made with their name"
[[ "$(state '.ips["fe-ip"].attachedTo')" == fe-server ]] || fail "IP not attached to their server"
grep -q 'eu-west-2a' "$FAKE_AWS_LOG" || fail "availability zone didn't follow the Region"
said "an A record named food with content"
grep -q '^S3_BUCKET=foodexploria-friend$' "$FAKE_SSH_DIR/env" || fail "their server's .env doesn't use their bucket"
pass "builds everything from nothing with their own names and Region, server included"
AWS_SETTINGS="$WORK/settings.env" BUCKET=foodexploria-other run "$SCRIPTS/setup.sh" --dry-run
said "S3 bucket foodexploria-other"
pass "an environment variable wins over the settings file"

if command -v aws >/dev/null && [[ "${SKIP_CLI_CHECK:-}" != 1 ]]; then
  echo "AWS CLI accepts every command the scripts sent"
  # Each call goes to a closed local port: the CLI checks the options first, then fails to connect.
  # "Could not connect" means the options were fine; anything else means a wrong command or option.
  bad=0
  sort -u "$FAKE_AWS_LOG" > "$WORK/unique.log"
  while IFS= read -r line; do
    mapfile -d '' -t argv < <(jq -j '.[] | ., "\u0000"' <<<"$line")
    [[ "${argv[4]:-}" == s3 || "${argv[3]:-}" == s3 ]] && continue   # s3 rm/ls are high-level commands
    err="$(AWS_ACCESS_KEY_ID=x AWS_SECRET_ACCESS_KEY=x AWS_MAX_ATTEMPTS=1 \
      timeout 20 aws --endpoint-url http://127.0.0.1:9 "${argv[@]}" 2>&1 >/dev/null || true)"
    if ! grep -q 'Could not connect' <<<"$err"; then
      printf '  rejected: aws %s\n    %s\n' "${argv[*]:4}" "$(head -n 3 <<<"$err")" >&2
      bad=1
    fi
  done < "$WORK/unique.log"
  (( bad == 0 )) || fail "the AWS CLI rejected some commands"
  pass "$(wc -l < "$WORK/unique.log" | tr -d ' ') distinct calls accepted"
fi

echo "All $passed checks passed."
