#!/bin/bash

# Define the root directory
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

OVERWRITE=false

# Check if we are in an interactive shell
if [ -t 0 ]; then
    read -p "Do you want to overwrite ALL existing .env files with templates? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        OVERWRITE=true
    fi
fi

echo "Setting up environment files..."

# Function to copy template to .env if .env doesn't exist
setup_env() {
    local template_path="$1"
    local target_path="$2"
    local port="$3"

    if [ -f "$target_path" ]; then
        if [ "$OVERWRITE" = "true" ]; then
            if [ -f "$template_path" ]; then
                cp "$template_path" "$target_path"
                # Replace the PORT line with the correct port
                if [ ! -z "$port" ]; then
                    sed -i '' "s/^PORT=.*/PORT=$port/" "$target_path"
                fi
                echo "  + Overwrote $target_path from template (Port: $port)"
            else
                echo "  ! Template $template_path not found"
            fi
        else
            echo "  ✓ $target_path already exists (skipping)"
        fi
    else
        if [ -f "$template_path" ]; then
            cp "$template_path" "$target_path"
            # Replace the PORT line with the correct port
            if [ ! -z "$port" ]; then
                sed -i '' "s/^PORT=.*/PORT=$port/" "$target_path"
            fi
            echo "  + Created $target_path from template (Port: $port)"
        else
            echo "  ! Template $template_path not found"
        fi
    fi
}

# 1. hsoa-appservice-arrive
setup_env "$ROOT_DIR/templates/appservice.env.tpl" "$ROOT_DIR/hsoa-appservice-arrive/.env" "3000"

# 2. hsoa-appservice-auth
setup_env "$ROOT_DIR/templates/appservice.env.tpl" "$ROOT_DIR/hsoa-appservice-auth/.env" "3001"

# 3. hsoa-microservice-brokerage
setup_env "$ROOT_DIR/templates/microservice.env.tpl" "$ROOT_DIR/hsoa-microservice-brokerage/.env" "3002"

# 4. hsoa-microservice-consumer
setup_env "$ROOT_DIR/templates/microservice.env.tpl" "$ROOT_DIR/hsoa-microservice-consumer/.env" "3003"

echo "Environment setup complete."
