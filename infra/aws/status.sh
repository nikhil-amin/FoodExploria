#!/usr/bin/env bash
# Shows what FoodExploria has on AWS right now and roughly what it costs a month. Changes nothing.
#
#   ./status.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

parse_common_flags "$@"
preflight
total=0
add() { total="$(awk -v a="$total" -v b="$1" 'BEGIN { printf "%.2f", a + b }')"; }

step "Server"
if exists lightsail get-instance --instance-name "$INSTANCE"; then
  info="$(aws_read lightsail get-instance --instance-name "$INSTANCE")"
  bundle="$(jq -r .instance.bundleId <<<"$info")"
  price="$(aws_read lightsail get-bundles | jq -r --arg b "$bundle" '.bundles[] | select(.bundleId == $b) | .price')"
  say "  $INSTANCE: $(jq -r .instance.state.name <<<"$info"), plan $bundle, \$${price:-?} a month (billed when stopped too)"
  add "${price:-0}"
else
  say "  No server called $INSTANCE"
fi

step "Static IP"
if exists lightsail get-static-ip --static-ip-name "$STATIC_IP"; then
  ip="$(aws_read lightsail get-static-ip --static-ip-name "$STATIC_IP")"
  if [[ "$(jq -r .staticIp.isAttached <<<"$ip")" == true ]]; then
    say "  $(jq -r .staticIp.ipAddress <<<"$ip"), attached to $(jq -r .staticIp.attachedTo <<<"$ip") (free)"
  else
    say "  $(jq -r .staticIp.ipAddress <<<"$ip"), not attached: about \$3.60 a month until you attach or release it"
    add 3.60
  fi
else
  say "  None"
fi

step "Snapshots"
snaps="$(aws_read lightsail get-instance-snapshots | jq -c --arg i "$INSTANCE" \
  '[.instanceSnapshots[] | select(.fromInstanceName == $i)]')"
if [[ "$(jq length <<<"$snaps")" == 0 ]]; then
  say "  None"
else
  jq -r '.[] | "  \(.name): \(.state), \(.sizeInGb) GB"' <<<"$snaps"
  gb="$(jq '[.[].sizeInGb] | add' <<<"$snaps")"
  say "  Up to about \$$(awk -v g="$gb" 'BEGIN { printf "%.2f", g * 0.05 }') a month (billed on the space actually used)"
  add "$(awk -v g="$gb" 'BEGIN { printf "%.2f", g * 0.05 }')"
fi

step "S3 bucket"
if exists s3api head-bucket --bucket "$BUCKET"; then
  for prefix in dishes backups; do
    summary="$(awscli s3 ls "s3://$BUCKET/$prefix/" --recursive --summarize | tail -n 2 | awk -F': *' '{print $2}' | paste -sd' ')"
    say "  $prefix/: ${summary/ / objects, } bytes"
  done
  say "  A few cents a month at this size"
else
  say "  No bucket called $BUCKET"
fi

step "Access"
if exists iam get-user --user-name "$APP_USER"; then
  say "  App user $APP_USER: $(aws_read iam list-access-keys --user-name "$APP_USER" | jq '.AccessKeyMetadata | length') access key(s)"
else
  say "  No app user"
fi
people="$(aws_read iam list-users --path-prefix "$PEOPLE_PATH" | jq -r '[.Users[].UserName | sub("^'"$APP"'-"; "")] | join(", ")')"
say "  People (access.sh): ${people:-nobody}. Team members invited in AWS Settings aren't shown here."

step "Rough monthly cost"
say "  About \$$total a month, before credits. AWS Settings > Billing has the real numbers."
