#!/bin/bash
set -e

# This script is used by the Docker container CMD
echo "Running Production Server..."

# Apply database migrations
echo "Applying database migrations..."
alembic upgrade head

# Start Uvicorn server (no reload)
echo "Starting Uvicorn server..."
uvicorn app.main:app --host 0.0.0.0 --port 8000