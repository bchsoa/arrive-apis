#!/bin/zsh
# Generate Stage/Prod Deployment Changelog for arrive-apis
# Usage: ./generate-changelog.sh <from-commit> <to-commit> [environment]
# Example: ./generate-changelog.sh 2fdf5a7f c1cabdf2 stage

set -e

FROM_COMMIT=${1:-""}
TO_COMMIT=${2:-"HEAD"}
ENVIRONMENT=${3:-"stage"}

if [ -z "$FROM_COMMIT" ]; then
    echo "Usage: ./generate-changelog.sh <from-commit> <to-commit> [environment]"
    echo ""
    echo "Examples:"
    echo "  ./generate-changelog.sh 2fdf5a7f c1cabdf2 stage"
    echo "  ./generate-changelog.sh v1.0.0 v1.1.0-rc1 prod"
    echo ""
    echo "To find the last deployed commit:"
    echo "  - Check GitHub Actions for the last successful deployment"
    echo "  - Or check /health endpoint for the commit hash"
    exit 1
fi

# Resolve short commits to full
FROM_FULL=$(git rev-parse --short "$FROM_COMMIT" 2>/dev/null || echo "$FROM_COMMIT")
TO_FULL=$(git rev-parse --short "$TO_COMMIT" 2>/dev/null || echo "$TO_COMMIT")

COMMIT_COUNT=$(git rev-list --count "$FROM_COMMIT".."$TO_COMMIT" 2>/dev/null || echo "?")

REPO_URL="https://github.com/HomeServicesOfAmerica/arrive-apis"

ENV_UPPER=$(echo "$ENVIRONMENT" | tr '[:lower:]' '[:upper:]')
echo "# ARRIVE-APIS $ENV_UPPER Deployment Changelog"
echo ""
echo "**From:** \`$FROM_FULL\`"
echo "**To:** \`$TO_FULL\`"
echo "**Compare:** $REPO_URL/compare/$FROM_FULL...$TO_FULL"
echo ""
echo "---"
echo ""
echo "## Commits ($COMMIT_COUNT total)"
echo ""
git log --oneline --no-merges "$FROM_COMMIT".."$TO_COMMIT" | while read line; do
    HASH=$(echo "$line" | cut -d' ' -f1)
    MSG=$(echo "$line" | cut -d' ' -f2-)
    echo "- [\`$HASH\`]($REPO_URL/commit/$HASH) $MSG"
done

echo ""
echo "---"
echo ""
echo "## Key Features"
echo ""
git log --oneline --no-merges "$FROM_COMMIT".."$TO_COMMIT" | grep -iE "(BLD|PLAT)-[0-9]+" | head -20 | while read line; do
    TICKET=$(echo "$line" | grep -oE "(BLD|PLAT)-[0-9]+" | head -1)
    MSG=$(echo "$line" | cut -d' ' -f2-)
    if [ -n "$TICKET" ]; then
        echo "- **$TICKET**: $MSG"
    fi
done

echo ""
echo "---"
echo ""
echo "## Database Migrations"
echo ""
echo "Check pending migrations in brokerage service:"
echo ""
echo "\`\`\`"
ls -1 hsoa-microservice-brokerage/src/db/migrations/*.ts 2>/dev/null | xargs -I {} basename {} | sort -t'-' -k1 -n | tail -10
echo "\`\`\`"
echo ""
echo "**Run migration check commands to compare environments:**"
echo "See: \`deploy/MIGRATION_CHECK_COMMANDS.md\`"
