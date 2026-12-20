#!/usr/bin/env bash
# Build the Nadir image and optionally push it. Registry is a convenience only: Render builds from the repo.
# Usage: ./build-and-push-docker-image.sh [--push]   (set IMAGE=ghcr.io/<user>/nadir:latest to override)
set -euo pipefail
IMAGE="${IMAGE:-nadir:latest}"
docker build -t "$IMAGE" .
if [[ "${1:-}" == "--push" ]]; then
  docker push "$IMAGE"
fi
echo "Built $IMAGE"
