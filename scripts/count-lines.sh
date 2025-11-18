#!/bin/bash

# Lines of Code Counter Script
# Counts TypeScript source files in the HSOA Arrive APIs monorepo
# Excludes test files (.spec.ts) and generated code

cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1

echo "╔════════════════════════════════════════════════════════════╗"
echo "║          HSOA Arrive APIs - Lines of Code Report          ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "APPSERVICES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

appservice_total=0

for dir in hsoa-appservice-arrive hsoa-appservice-auth; do
  if [ -d "$dir/src" ]; then
    result=$(find "$dir/src" -name "*.ts" ! -name "*.spec.ts" 2>/dev/null | xargs wc -l 2>/dev/null | grep total)
    lines=$(echo "$result" | awk '{print $1}')
    files=$(find "$dir/src" -name "*.ts" ! -name "*.spec.ts" 2>/dev/null | wc -l | xargs)
    printf "  %-30s %4s files  %5s lines\n" "$dir" "$files" "$lines"
    appservice_total=$((appservice_total + lines))
  fi
done
echo "  ────────────────────────────────────────────────────────"
printf "  %-30s           %5s lines\n" "APPSERVICES TOTAL" "$appservice_total"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "MICROSERVICES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

microservice_total=0

for dir in hsoa-microservice-brokerage hsoa-microservice-consumer; do
  if [ -d "$dir/src" ]; then
    result=$(find "$dir/src" -name "*.ts" ! -name "*.spec.ts" 2>/dev/null | xargs wc -l 2>/dev/null | grep total)
    lines=$(echo "$result" | awk '{print $1}')
    files=$(find "$dir/src" -name "*.ts" ! -name "*.spec.ts" 2>/dev/null | wc -l | xargs)
    printf "  %-30s %4s files  %5s lines\n" "$dir" "$files" "$lines"
    microservice_total=$((microservice_total + lines))
  fi
done
echo "  ────────────────────────────────────────────────────────"
printf "  %-30s           %5s lines\n" "MICROSERVICES TOTAL" "$microservice_total"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "API LIBRARIES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

api_total=0

for dir in hsoa-api-auth hsoa-api-brokerage; do
  if [ -d "$dir/src" ]; then
    result=$(find "$dir/src" -name "*.ts" ! -name "*.spec.ts" 2>/dev/null | xargs wc -l 2>/dev/null | grep total)
    lines=$(echo "$result" | awk '{print $1}')
    files=$(find "$dir/src" -name "*.ts" ! -name "*.spec.ts" 2>/dev/null | wc -l | xargs)
    printf "  %-30s %4s files  %5s lines\n" "$dir" "$files" "$lines"
    api_total=$((api_total + lines))
  fi
done
echo "  ────────────────────────────────────────────────────────"
printf "  %-30s           %5s lines\n" "API LIBRARIES TOTAL" "$api_total"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "SHARED LIBRARIES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

library_total=0

for dir in hsoa-library-commons hsoa-library-config; do
  if [ -d "$dir/src" ]; then
    result=$(find "$dir/src" -name "*.ts" ! -name "*.spec.ts" 2>/dev/null | xargs wc -l 2>/dev/null | grep total)
    lines=$(echo "$result" | awk '{print $1}')
    files=$(find "$dir/src" -name "*.ts" ! -name "*.spec.ts" 2>/dev/null | wc -l | xargs)
    printf "  %-30s %4s files  %5s lines\n" "$dir" "$files" "$lines"
    library_total=$((library_total + lines))
  fi
done
echo "  ────────────────────────────────────────────────────────"
printf "  %-30s           %5s lines\n" "SHARED LIBRARIES TOTAL" "$library_total"
echo ""

# Calculate grand total
grand_total=$((appservice_total + microservice_total + api_total + library_total))

# Additional statistics
total_files=$(find . -path "*/src/*" -name "*.ts" ! -path "*/node_modules/*" ! -path "*/dist/*" ! -name "*.spec.ts" | wc -l | xargs)
test_files=$(find . -path "*/src/*" -name "*.spec.ts" ! -path "*/node_modules/*" ! -path "*/dist/*" | wc -l | xargs)

# Calculate percentages
appservice_pct=$((appservice_total * 100 / grand_total))
microservice_pct=$((microservice_total * 100 / grand_total))
api_pct=$((api_total * 100 / grand_total))
library_pct=$((library_total * 100 / grand_total))

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "ADDITIONAL STATISTICS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
printf "  Total TypeScript source files: %s\n" "$total_files"
printf "  Total test files (.spec.ts): %s\n" "$test_files"
printf "  Average lines per source file: ~%s lines\n" $((grand_total / total_files))
echo ""
echo "  Lines per project type:"
printf "    • Microservices: %s lines (%s%%)\n" "$microservice_total" "$microservice_pct"
printf "    • API Libraries: %s lines (%s%%)\n" "$api_total" "$api_pct"
printf "    • Appservices:   %s lines (%s%%)\n" "$appservice_total" "$appservice_pct"
printf "    • Shared Libs:   %s lines (%s%%)\n" "$library_total" "$library_pct"
echo ""

echo "╔════════════════════════════════════════════════════════════╗"
printf "║  %-34s %19s  ║\n" "GRAND TOTAL" "$grand_total lines"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "Note: Excludes test files (.spec.ts), node_modules, and dist folders"
