#!/bin/bash

# Reset Database Script
# This script will:
# 1. Stop and remove Docker containers
# 2. Delete postgres-data folder
# 3. Delete all existing migrations
# 4. Start Docker containers
# 5. Generate new migrations for all services
# 6. Optionally run migrations and load test data

set -e  # Exit on error

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# cd "$SCRIPT_DIR"

echo "========================================"
echo "Database Reset Script"
echo "========================================"
echo ""

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Step 1: Stop Docker containers
echo -e "${YELLOW}[1/7] Stopping Docker containers...${NC}"
docker-compose down
echo -e "${GREEN}✓ Docker containers stopped${NC}"
echo ""

# Step 2: Delete postgres-data folder
echo -e "${YELLOW}[2/7] Deleting postgres-data folder...${NC}"
if [ -d "postgres-data" ]; then
    rm -rf postgres-data
    echo -e "${GREEN}✓ postgres-data folder deleted${NC}"
else
    echo -e "${YELLOW}! postgres-data folder not found (already clean)${NC}"
fi
echo ""

# Step 3: Delete all existing migrations
echo -e "${YELLOW}[3/7] Deleting existing migrations...${NC}"
rm -f hsoa-appservice-auth/src/db/migrations/*.ts
rm -f hsoa-microservice-brokerage/src/db/migrations/*.ts
rm -f hsoa-microservice-consumer/src/db/migrations/*.ts
echo -e "${GREEN}✓ All migrations deleted${NC}"
echo ""

# Step 4: Start Docker containers
echo -e "${YELLOW}[4/7] Starting Docker containers...${NC}"
docker-compose up -d
echo -e "${GREEN}✓ Docker containers started${NC}"
echo ""

# Step 5: Wait for PostgreSQL to be healthy
echo -e "${YELLOW}[5/7] Waiting for PostgreSQL to be ready...${NC}"
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if docker exec hsoa-postgres pg_isready -U admin -d hsoa_db > /dev/null 2>&1; then
        echo -e "${GREEN}✓ PostgreSQL is ready${NC}"
        break
    fi
    attempt=$((attempt + 1))
    echo "  Waiting... ($attempt/$max_attempts)"
    sleep 2
done

if [ $attempt -eq $max_attempts ]; then
    echo -e "${RED}✗ PostgreSQL failed to start${NC}"
    exit 1
fi
echo ""

# Step 6: Generate new migrations
echo -e "${YELLOW}[6/7] Generating new migrations...${NC}"

echo "  → hsoa-appservice-auth..."
cd hsoa-appservice-auth
npm run typeorm -- migration:generate ./src/db/migrations/db-init -d ./src/db/data-source.ts
cd ..
echo -e "${GREEN}  ✓ Auth migration generated${NC}"

echo "  → hsoa-microservice-brokerage..."
cd hsoa-microservice-brokerage
npm run typeorm -- migration:generate ./src/db/migrations/db-init -d ./src/db/data-source.ts
cd ..
echo -e "${GREEN}  ✓ Brokerage migration generated${NC}"

echo "  → hsoa-microservice-consumer..."
cd hsoa-microservice-consumer
npm run typeorm -- migration:generate ./src/db/migrations/db-init -d ./src/db/data-source.ts
cd ..
echo -e "${GREEN}  ✓ Consumer migration generated${NC}"

echo "  → hsoa-microservice-documents..."
cd hsoa-microservice-documents
npm run typeorm -- migration:generate ./src/db/migrations/db-init -d ./src/db/data-source.ts
cd ..
echo -e "${GREEN}  ✓ Consumer migration generated${NC}"

echo ""
echo -e "${GREEN}✓ All migrations generated${NC}"
echo ""

# Step 7: Ask if user wants to run migrations
echo -e "${YELLOW}[7/7] Run migrations now?${NC}"
read -p "Run migrations? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo -e "${YELLOW}Running migrations...${NC}"

    echo "  → hsoa-appservice-auth..."
    cd hsoa-appservice-auth
    npm run typeorm -- migration:run -d ./src/db/data-source.ts
    cd ..
    echo -e "${GREEN}  ✓ Auth migrations complete${NC}"

    echo "  → hsoa-microservice-brokerage..."
    cd hsoa-microservice-brokerage
    npm run typeorm -- migration:run -d ./src/db/data-source.ts
    cd ..
    echo -e "${GREEN}  ✓ Brokerage migrations complete${NC}"

    echo "  → hsoa-microservice-consumer..."
    cd hsoa-microservice-consumer
    npm run typeorm -- migration:run -d ./src/db/data-source.ts
    cd ..
    echo -e "${GREEN}  ✓ Consumer migrations complete${NC}"

    echo "  → hsoa-microservice-documents..."
    cd hsoa-microservice-documents
    npm run typeorm -- migration:run -d ./src/db/data-source.ts
    cd ..
    echo -e "${GREEN}  ✓ Documents migrations complete${NC}"

    echo ""
    echo -e "${GREEN}✓ All migrations run successfully${NC}"

    # Ask if user wants to load test data
    echo ""
    echo -e "${YELLOW}Load test data?${NC}"
    read -p "Load test-data.sql? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        if [ -f "scripts/test-data.sql" ]; then
            echo ""
            echo -e "${YELLOW}Loading test data...${NC}"
            docker exec -i hsoa-postgres psql -U admin -d hsoa_db < scripts/test-data.sql
            echo -e "${GREEN}✓ Test data loaded${NC}"
        else
            echo -e "${RED}✗ test-data.sql not found${NC}"
        fi
    fi
else
    echo ""
    echo -e "${YELLOW}Skipping migration run${NC}"
    echo "To run migrations manually:"
    echo "  cd hsoa-appservice-auth && npm run typeorm -- migration:run -d ./src/db/data-source.ts"
    echo "  cd hsoa-microservice-brokerage && npm run typeorm -- migration:run -d ./src/db/data-source.ts"
    echo "  cd hsoa-microservice-consumer && npm run typeorm -- migration:run -d ./src/db/data-source.ts"
    echo "  cd hsoa-microservice-documents && npm run typeorm -- migration:run -d ./src/db/data-source.ts"
fi

echo ""
echo "========================================"
echo -e "${GREEN}Database reset complete!${NC}"
echo "========================================"
