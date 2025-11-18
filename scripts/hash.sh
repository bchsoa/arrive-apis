#!/bin/bash

# Hash Generator Shell Script
# Wrapper for generate-hash.ts

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# Run the TypeScript script with ts-node
npx ts-node "$SCRIPT_DIR/generate-hash.ts" "$@"
