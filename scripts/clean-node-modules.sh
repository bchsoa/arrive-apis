#!/bin/bash

# Deletes node_modules from root and all hsoa-* directories

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

echo "Cleaning node_modules from monorepo..."

# Delete root node_modules
if [ -d "$ROOT_DIR/node_modules" ]; then
  echo "Removing $ROOT_DIR/node_modules"
  rm -rf "$ROOT_DIR/node_modules"
fi

# Delete node_modules from all hsoa-* directories
for dir in "$ROOT_DIR"/hsoa-*/; do
  if [ -d "${dir}node_modules" ]; then
    echo "Removing ${dir}node_modules"
    rm -rf "${dir}node_modules"
  fi
done

echo "Done! Run 'pnpm install' to reinstall dependencies."
