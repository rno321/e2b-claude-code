#!/bin/bash

echo "=== DEBUG START ==="
echo "Current directory: $(pwd)"
echo "Current user: $(whoami)"
echo "Date: $(date)"

echo "=== CHECKING PREFECT ==="
which prefect
prefect version

echo "=== CHECKING ENVIRONMENT ==="
echo "PREFECT_API_URL: $PREFECT_API_URL"
echo "PATH: $PATH"
echo "PYTHONPATH: $PYTHONPATH"

echo "=== CHECKING NETWORK ==="
echo "Checking localhost connectivity..."
curl -v http://localhost:4200/api/health || echo "No server running yet"

echo "=== STARTING PREFECT SERVER ==="
echo "Starting Prefect server..."
prefect server start --host 0.0.0.0 --port 4200 --verbose 