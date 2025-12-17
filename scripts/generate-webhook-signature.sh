#!/bin/bash

# Generate HMAC-SHA256 signature for webhook payload
# Usage: ./generate-webhook-signature.sh <path-to-json-file>
#
# Note: This script compacts the JSON (removes whitespace) before signing
# because HTTPie will reformat the JSON when sending it.

if [ -z "$1" ]; then
  echo "Error: Please provide path to JSON payload file"
  echo "Usage: $0 <path-to-json-file>"
  exit 1
fi

PAYLOAD_FILE="$1"

if [ ! -f "$PAYLOAD_FILE" ]; then
  echo "Error: File not found: $PAYLOAD_FILE"
  exit 1
fi

# Load ESIGN_WEBHOOK_SECRET from hsoa-appservice-arrive/.env if it exists
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../hsoa-appservice-arrive/.env"

if [ -f "$ENV_FILE" ]; then
  # Source the .env file and extract ESIGN_WEBHOOK_SECRET
  export $(grep -v '^#' "$ENV_FILE" | grep ESIGN_WEBHOOK_SECRET | xargs)
fi

# Use ESIGN_WEBHOOK_SECRET from environment, or default to test secret
WEBHOOK_SECRET="${ESIGN_WEBHOOK_SECRET:-test-webhook-secret-12345}"

# Generate signature from the file as-is (HTTPie preserves formatting when using < file)
# Note: We need to read the exact file content without adding/removing newlines
SIGNATURE=$(cat "$PAYLOAD_FILE" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -binary | base64)

echo "$SIGNATURE"
