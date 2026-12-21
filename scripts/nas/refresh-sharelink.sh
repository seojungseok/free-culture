#!/bin/sh
set -eu
# Public shopping feeds are retired. Do not start a vendor session or read
# credentials during normal deploys. The runner still verifies the public site.
if [ "${MWOHAJI_REFRESH_TOSS:-0}" != "1" ]; then
  printf '%s\n' 'SHARELINK_SYNC_DISABLED'
  exit 0
fi
APP="/volume1/projects/free-culture/app"
ENV_FILE="$APP/runtime/sharelink.env"
# Never source the env file, or print the Docker/Node error text: either may
# contain credentials. Only emit a reason code and aggregate collector counts.
fail() {
  printf 'SHARELINK_SYNC_FAILED reason=%s exit=%s\n' "$1" "$2" >&2
  exit "$2"
}
[ -f "$ENV_FILE" ] && [ -s "$ENV_FILE" ] || fail env_missing_or_empty 78
chmod 600 "$ENV_FILE" || fail env_permissions 78
for key in TOSS_SHARELINK_ACCESS_KEY TOSS_SHARELINK_SECRET_KEY TOSS_SHARELINK_PUBLISHER_ID; do
  grep -Eq "^${key}=[^[:space:]]+" "$ENV_FILE" || fail env_incomplete 78
done
DOCKER="/var/packages/ContainerManager/target/usr/bin/docker"
[ -x "$DOCKER" ] || DOCKER="$(command -v docker)" || fail docker_missing 127
mkdir -p "$APP/runtime/sharelink/public" "$APP/runtime/sharelink/state"
chmod 755 "$APP/runtime/sharelink/public"
chmod 700 "$APP/runtime/sharelink/state"
status=0
result="$("$DOCKER" run --rm --stop-timeout 45 --network bridge --env-file "$ENV_FILE" \
  -e TOSS_SHARELINK_STATE_DIR=/state -e TOSS_SHARELINK_PUBLIC_FILE=/output/editorial.json \
  -e TOSS_FOOD_LINKS_FILE=/catalog.json -v "$APP/data/home-food-links.json:/catalog.json:ro" \
  -v "$APP/scripts/sharelink:/work:ro" -v "$APP/runtime/sharelink/state:/state" \
  -v "$APP/runtime/sharelink/public:/output" -w /work node:20-bookworm-slim node sync.mjs 2>&1)" || status=$?
printf '%s\n' "$result" | awk '/^SHARELINK_SYNC_(OK|PARTIAL) products=[0-9]+ verifiedTimedDeals=[0-9]+$/ || /^SHARELINK_SYNC_CACHED products=[0-9]+$/'
if [ "$status" -ne 0 ]; then
  case "$result" in
    *'Sharelink operation already running'*) reason=operation_locked ;;
    *'Sharelink cooldown active'*) reason=cooldown ;;
    *'SHARELINK_OPENAPI_QUOTA_EXCEEDED'*|*'Sharelink 429 '*) reason=provider_limit ;;
    *'TOKEN_FAILED'*|*'Sharelink 401 '*|*'Sharelink 403 '*) reason=authorization ;;
    *'SHARELINK_SYNC_PARTIAL'*) reason=partial ;;
    *) reason=collector_or_container ;;
  esac
  fail "$reason" "$status"
fi
case "$result" in
  *'SHARELINK_SYNC_SKIPPED scheduled maintenance'*)
    printf 'SHARELINK_SYNC_SKIPPED scheduled maintenance\n'
    exit 0 ;;
esac
[ -s "$APP/runtime/sharelink/public/editorial.json" ] || fail feed_missing 1
chmod 644 "$APP/runtime/sharelink/public/editorial.json"
