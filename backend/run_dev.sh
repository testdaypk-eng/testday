#!/bin/bash
set -e
# Run this from the /app directory (inside the container)
echo "Running Development Server..."

# Apply database migrations
echo "Applying database migrations..."
alembic upgrade head # This command is now globally available

# Start Uvicorn server with reload
echo "Starting Uvicorn server with --reload..."
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload