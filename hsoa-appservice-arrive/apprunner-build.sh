#!/bin/bash
set -e  # Exit on error
set -x  # Print commands

echo "=== Starting App Runner Build ==="

echo "=== Current directory ==="
pwd
ls -la

echo "=== Node/NPM/PNPM versions ==="
node --version
npm --version
pnpm --version || echo "pnpm not found"

echo "=== Navigating to monorepo root ==="
cd ..
pwd
ls -la

echo "=== Checking for workspace files ==="
test -f pnpm-workspace.yaml && echo "✓ pnpm-workspace.yaml found" || echo "✗ pnpm-workspace.yaml NOT FOUND"
test -f pnpm-lock.yaml && echo "✓ pnpm-lock.yaml found" || echo "✗ pnpm-lock.yaml NOT FOUND"
test -f package.json && echo "✓ package.json found" || echo "✗ package.json NOT FOUND"

echo "=== Installing dependencies ==="
pnpm install --frozen-lockfile

echo "=== Building hsoa-appservice-arrive ==="
pnpm --filter hsoa-appservice-arrive build

echo "=== Checking build output ==="
ls -la hsoa-appservice-arrive/dist/ || echo "✗ dist directory not found!"

echo "=== Build complete! ==="
