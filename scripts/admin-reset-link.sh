#!/usr/bin/env bash
# Forgot the admin password? Prints a one-time reset link for the live site (taoinsurance.ge) in this terminal.
# Connects to the server database through an SSH tunnel, like deploy-aws.sh. Needs the SSH key ~/.ssh/tao_lightsail.
#
# Usage (from the project folder):  bash scripts/admin-reset-link.sh you@example.com
#        without an email it lists the admin accounts.
set -euo pipefail

HOST=${TAO_HOST:-ubuntu@13.62.200.190}
KEY=${TAO_SSH_KEY:-$HOME/.ssh/tao_lightsail}
PORT=${TAO_TUNNEL_PORT:-54329}
SSH="ssh -i $KEY -o ConnectTimeout=15"
WORK=$(mktemp -d)
CTL=$WORK/tunnel.sock
cleanup() {
  $SSH -S "$CTL" -O exit "$HOST" >/dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT

(
  umask 077
  $SSH "$HOST" 'sudo grep -v "^DATABASE_URL=" /home/tao/secrets/app.env' > "$WORK/.env"
  echo "DATABASE_URL=postgresql://tao:$($SSH "$HOST" 'sudo cat /home/tao/secrets/dbpass')@127.0.0.1:$PORT/tao" >> "$WORK/.env"
)
$SSH -f -N -M -S "$CTL" -o ExitOnForwardFailure=yes -L "$PORT:127.0.0.1:5432" "$HOST"
set -a; . "$WORK/.env"; set +a
EMAIL="${1:-}" npx payload run scripts/admin-reset-link.ts 2>&1 | grep -v "No email adapter"
