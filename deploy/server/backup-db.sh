#!/usr/bin/env bash
# Dumps the PostgreSQL database, keeps the last 7 dumps on the server and copies each one to the
# private backups/ folder of the S3 bucket. Run it from cron on the server, for example every night:
#   15 2 * * * $HOME/foodexploria/backup-db.sh >> $HOME/backups/backup.log 2>&1
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/foodexploria}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
KEEP_LOCAL="${KEEP_LOCAL:-7}"

cd "$APP_DIR"
# Read single values from .env without running it as a script (values may contain spaces).
env_value() { grep -E "^$1=" .env | tail -n 1 | cut -d= -f2-; }
S3_BUCKET="$(env_value S3_BUCKET)"
S3_REGION="$(env_value S3_REGION)"
AWS_ACCESS_KEY_ID="$(env_value AWS_ACCESS_KEY_ID)"
AWS_SECRET_ACCESS_KEY="$(env_value AWS_SECRET_ACCESS_KEY)"
export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY

mkdir -p "$BACKUP_DIR"
stamp="$(date -u +%Y-%m-%dT%H%MZ)"
file="$BACKUP_DIR/foodexploria-$stamp.sql.gz"

docker compose -f compose.prod.yml exec -T db pg_dump -U foodexploria --no-owner foodexploria | gzip > "$file"
echo "$(date -u +%FT%TZ) wrote $file ($(du -h "$file" | cut -f1))"

# Upload with the official AWS CLI image, so the server needs no AWS CLI install.
docker run --rm -i \
  -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_DEFAULT_REGION="${S3_REGION:-ap-southeast-2}" \
  amazon/aws-cli s3 cp - "s3://$S3_BUCKET/backups/$(basename "$file")" < "$file"
echo "$(date -u +%FT%TZ) uploaded to s3://$S3_BUCKET/backups/"

# Keep only the newest dumps on the server.
ls -1t "$BACKUP_DIR"/foodexploria-*.sql.gz | tail -n +"$((KEEP_LOCAL + 1))" | xargs -r rm --
