#!/usr/bin/env bash
set -euo pipefail
[[ $# == 3 && $1 =~ ^(deploy|rollback|dry-run)$ && $2 =~ ^sha256:[0-9a-f]{64}$ && $3 =~ ^sha256:[0-9a-f]{64}$ ]] || { echo 'Usage: deploy-manual.sh deploy|rollback|dry-run API_DIGEST WEB_DIGEST' >&2; exit 64; }
# Registry username and short-lived token are read from stdin by the host controller.
# Configure IdentityFile and pinned known_hosts in your local SSH configuration.
exec ssh -T -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes "${PORTFOLIO_SSH:-deploy-portfolio@62.72.9.20}" "$1 $2 $3"
