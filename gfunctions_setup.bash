#!/usr/bin/env bash
set -euo pipefail

# Load envs from .env if present (do not hardcode secrets here)
if [[ -f .env ]]; then
  # Export all variables defined in .env
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

# Validate required env vars
: "${SWITCHBOT_TOKEN:?Set SWITCHBOT_TOKEN in environment or .env}"
: "${SWITCHBOT_SECRET:?Set SWITCHBOT_SECRET in environment or .env}"
: "${SWITCHBOT_DEVICE_ID:?Set SWITCHBOT_DEVICE_ID in environment or .env}"
: "${FUNCTION_NAME:?Set FUNCTION_NAME in environment or .env}"
# Optional local auth token for simple GET auth (if you use it)
: "${TOKEN:=}"

# Optional deployment settings with defaults
REGION="${REGION:-asia-northeast1}"
RUNTIME="${RUNTIME:-python312}"

echo "Deploying Cloud Function '${FUNCTION_NAME}' to ${REGION}..."
gcloud functions deploy "${FUNCTION_NAME}" \
  --gen2 \
  --runtime "${RUNTIME}" \
  --region "${REGION}" \
  --entry-point lock_control \
  --trigger-http \
  --source . \
  --allow-unauthenticated \
  --set-env-vars SWITCHBOT_TOKEN="$SWITCHBOT_TOKEN",SWITCHBOT_SECRET="$SWITCHBOT_SECRET",SWITCHBOT_DEVICE_ID="$SWITCHBOT_DEVICE_ID",TOKEN="$TOKEN"

echo "Done. Function deployed: ${FUNCTION_NAME}"
echo "Test with: curl -sSf https://${REGION}-<project-id>.cloudfunctions.net/${FUNCTION_NAME}?auth_token=\"$TOKEN\"&mode=lock"
echo "Replace <project-id> with your actual Google Cloud project ID."
