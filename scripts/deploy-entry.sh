#!/bin/sh
set -eu
set -f
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
# Intentional splitting after disabling glob expansion; every argument is validated.
# shellcheck disable=SC2086
set -- ${SSH_ORIGINAL_COMMAND:-}
[ "$#" -eq 3 ] || exit 64
case "$1" in deploy|rollback|dry-run) ;; *) exit 64;; esac
printf '%s\n' "$2" | grep -Eq '^sha256:[0-9a-f]{64}$' || exit 64
printf '%s\n' "$3" | grep -Eq '^sha256:[0-9a-f]{64}$' || exit 64
exec doas /usr/local/sbin/deploy-portfolio "$1" "$2" "$3"
