#!/usr/bin/env bash
# One-time (and safe to repeat) local setup, then starts the site.
# Usage: npm run setup
set -euo pipefail

cd "$(dirname "$0")/.."

step() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }

step "Checking tools"
command -v node >/dev/null || { echo "Node.js 22+ is required: https://nodejs.org"; exit 1; }
command -v docker >/dev/null || { echo "Docker is required: https://docs.docker.com/get-docker/"; exit 1; }
node_major=$(node -p 'process.versions.node.split(".")[0]')
if [ "$node_major" -lt 22 ]; then
  echo "Node.js 22+ is required (found $(node -v))."
  exit 1
fi

if [ ! -f .env ]; then
  step "Creating .env from .env.example"
  cp .env.example .env
fi

step "Installing packages"
npm install

step "Starting Postgres and Mailpit"
docker compose up -d --wait

step "Applying database migrations"
npx prisma migrate deploy

step "Loading sample data"
npx prisma db seed

if [ "${SETUP_SKIP_DEV:-}" = "1" ]; then
  step "Setup done (SETUP_SKIP_DEV=1, not starting the site)"
  exit 0
fi

step "Starting the site at http://localhost:3000 (Ctrl+C to stop)"
npm run dev
