#!/usr/bin/env bash
# =============================================================================
# TG-Stories — daily render + deliver
# Renders your active deck, then DMs the PNGs to your Telegram bot.
# Run it by hand to test, or let the scheduler run it (see schedule.js).
#
#   bash run-daily.sh
#
# Reads settings from .env (TG_BOT_TOKEN, TG_CHAT_ID, DATA, CONFIG, OUTPUT_DIR).
# =============================================================================
set -euo pipefail

# Always work from the repo root, even when cron runs us from elsewhere.
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# cron runs with a bare PATH — make sure node/npm are findable.
export PATH="/usr/local/bin:/usr/bin:/bin:${HOME}/.npm-global/bin:${PATH}"

# Load your settings/secrets from .env if present.
if [ -f .env ]; then set -a; . ./.env; set +a; fi

DATA="${DATA:-examples/irev-showcase.json}"
CONFIG="${CONFIG:-config.irev.js}"
OUTPUT_DIR="${OUTPUT_DIR:-output}"

mkdir -p "$OUTPUT_DIR" logs

# Send only TODAY's deck — clear stale top-level PNGs first (subfolders untouched).
rm -f "$OUTPUT_DIR"/*.png 2>/dev/null || true

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Rendering ${DATA} ..."
node render-card.js --config "$CONFIG" --data "$DATA" --output-dir "$OUTPUT_DIR"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Delivering from ${OUTPUT_DIR} ..."
node deliver.js --dir "$OUTPUT_DIR"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Done."
