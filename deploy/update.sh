#!/usr/bin/env bash
# Pull the latest version and restart the API.
#
# Run as your personal admin user (the one with sudo), not as root:
#   sudo bash /opt/dsg-homepage/deploy/update.sh
#
# Build artefacts stay owned by `dsg-api`, which is the user the service runs as.

set -euo pipefail

APP_DIR=/opt/dsg-homepage
SERVICE=dsg-api.service
RUN_AS=dsg-api

[[ -d "$APP_DIR/.git" ]] || { echo "ERROR: $APP_DIR is not a git checkout" >&2; exit 1; }

# The build reads .env.local, not just the running service: next.config.ts takes
# CORS_ALLOWED_ORIGIN from it and NEXT_PUBLIC_* values are inlined into the bundle.
# next only warns when it cannot read the file and then builds with the wrong values
# baked in, which surfaces much later as a browser blocking every API response.
if ! sudo -u "$RUN_AS" test -r "$APP_DIR/.env.local"; then
	echo "ERROR: $RUN_AS cannot read $APP_DIR/.env.local" >&2
	echo "Fix:   sudo chown root:$RUN_AS $APP_DIR/.env.local && sudo chmod 640 $APP_DIR/.env.local" >&2
	exit 1
fi

echo "[update] fetching..."
sudo -u "$RUN_AS" git -C "$APP_DIR" pull --ff-only

# Full install, NOT --omit=dev: the build runs here and TypeScript, Tailwind and the
# Next CLI are devDependencies.
echo "[update] installing dependencies..."
sudo -u "$RUN_AS" npm --prefix "$APP_DIR" ci

echo "[update] clearing build output..."
sudo -u "$RUN_AS" rm -rf "$APP_DIR/.next"

echo "[update] building..."
sudo -u "$RUN_AS" npm --prefix "$APP_DIR" run build

# next.config.ts sets output: 'standalone'. That bundles server.js and a minimal
# node_modules, but it does NOT copy .next/static or public/ — the Dockerfile does
# those two COPY steps for the container build, and on bare metal nobody does them
# unless it happens here. Without them the server starts and then 404s every static
# asset, which looks like a broken deploy rather than a missing copy.
echo "[update] staging standalone assets..."
sudo -u "$RUN_AS" cp -r "$APP_DIR/.next/static" "$APP_DIR/.next/standalone/.next/static"
sudo -u "$RUN_AS" cp -r "$APP_DIR/public" "$APP_DIR/.next/standalone/public"

echo "[update] restarting $SERVICE ..."
systemctl restart "$SERVICE"

sleep 3
if systemctl is-active --quiet "$SERVICE"; then
	echo "[update] done — API is up."
else
	echo "[update] FAILED — service is not active. Last log lines:" >&2
	journalctl -u "$SERVICE" -n 30 --no-pager >&2
	exit 1
fi

# A green systemd state only means the process did not exit. Ask the API itself
# whether it can actually answer, so a missing env var or an unreachable database
# shows up here instead of on the live site.
echo "[update] checking the API..."
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 http://127.0.0.1:3001/api/server-status || echo 000)
if [[ $code == 200 ]]; then
	echo "[update] /api/server-status answered 200."
else
	echo "[update] WARNING: /api/server-status answered $code — check journalctl -u $SERVICE" >&2
fi
