#!/bin/sh
# Administrative wrapper; arguments: deploy|rollback|dry-run API_DIGEST WEB_DIGEST.
exec /usr/local/sbin/deploy-portfolio "$@"
