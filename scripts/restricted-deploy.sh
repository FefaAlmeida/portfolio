#!/bin/bash
# Install root-owned as /usr/local/sbin/deploy-portfolio. Host configuration is administrator-managed.
set -euo pipefail
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
umask 077
[[ $(id -u) == 0 && $# == 3 ]] || exit 64
operation=$1
api_digest=$2
web_digest=$3
[[ $operation =~ ^(deploy|rollback|dry-run)$ ]] || exit 64
[[ $api_digest =~ ^sha256:[0-9a-f]{64}$ && $web_digest =~ ^sha256:[0-9a-f]{64}$ ]] || exit 64
cd /opt/portfolio
for entry in /opt /opt/portfolio /opt/portfolio/.env /opt/portfolio/compose.yml ; do
 [[ ! -L $entry && $(stat -c %u "$entry") == 0 && $(stat -c %a "$entry") =~ ^[4567][0145][0145]$ ]] || { echo 'Untrusted host configuration' >&2; exit 1; }
done
export PORTFOLIO_API_IMAGE="ghcr.io/fefaalmeida/portfolio/api@$api_digest"
export PORTFOLIO_WEB_IMAGE="ghcr.io/fefaalmeida/portfolio/web@$web_digest"
[[ $operation != dry-run ]] || { printf 'Validated immutable images\n'; exit 0; }
mkdir -p /run/lock /root/security-deploy-history
exec 9>/run/lock/portfolio-deploy.lock
flock -n 9 || exit 1
compose=(docker compose --project-directory /opt/portfolio -f /opt/portfolio/compose.yml)
IFS= read -r registry_user
IFS= read -r registry_token
[[ $registry_user =~ ^[A-Za-z0-9_-]+(\[bot\])?$ && -n $registry_token ]] || exit 64
export DOCKER_CONFIG
DOCKER_CONFIG=$(mktemp -d /root/.deploy-registry.XXXXXX)
trap 'rm -rf -- "$DOCKER_CONFIG"' EXIT
printf '%s' "$registry_token" | docker login ghcr.io --username "$registry_user" --password-stdin >/dev/null
unset registry_token
docker pull "$PORTFOLIO_API_IMAGE"
docker pull "$PORTFOLIO_WEB_IMAGE"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
log="/root/security-deploy-history/portfolio-$stamp.log"
"${compose[@]}" images > "$log"
printf 'api=%s\nweb=%s\n' "$PORTFOLIO_API_IMAGE" "$PORTFOLIO_WEB_IMAGE" >> "$log"
if [[ $operation == deploy ]]; then
 "${compose[@]}" exec -T api npm run backup >> "$log" 2>&1
 # Release the SQLite writer lease before running migrations.
 "${compose[@]}" stop api
 "${compose[@]}" run --rm --no-deps -T api npm run migrate </dev/null >> "$log" 2>&1
fi
"${compose[@]}" up -d --no-deps --wait --wait-timeout 180 api web
# Never automatically roll an image back across an unknown schema change.
next=$(mktemp .env.image.XXXXXX)
awk '!/^PORTFOLIO_API_IMAGE=/ && !/^PORTFOLIO_WEB_IMAGE=/' .env > "$next"
printf 'PORTFOLIO_API_IMAGE=%s\nPORTFOLIO_WEB_IMAGE=%s\n' "$PORTFOLIO_API_IMAGE" "$PORTFOLIO_WEB_IMAGE" >> "$next"
chmod 600 "$next"
mv "$next" .env
printf 'Healthy deployment\n'
