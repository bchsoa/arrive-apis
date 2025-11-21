#!/bin/bash

echo "Cleaning up ports..."

# List of ports to check
PORTS=(3000 3001 3002 3003 3100 3101 3102)

for PORT in "${PORTS[@]}"; do
    PID=$(lsof -ti:$PORT)
    if [ ! -z "$PID" ]; then
        echo "  Killing process $PID on port $PORT"
        kill -9 $PID 2>/dev/null || true
    fi
done

echo "Ports cleaned."
