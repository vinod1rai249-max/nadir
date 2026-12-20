#!/bin/bash

# Build (and optionally push) the Docker image for Nadir.
# Render builds from the GitHub repo, so this script is a convenience.

set -e

# Configuration
# REGISTRY examples: ghcr.io/<user> or <dockerhub-user>. Leave empty to build locally only.
REGISTRY="${REGISTRY:-}"
IMAGE_NAME="nadir"
TAG="${1:-latest}"
IMAGE="${REGISTRY:+${REGISTRY}/}${IMAGE_NAME}:${TAG}"

echo "Building Docker image for Nadir..."
echo "Tag: $TAG"
echo ""

# Build image for linux/amd64 (matches Render)
echo "Building Docker image for linux/amd64..."
docker build --platform linux/amd64 -t "${IMAGE}" .

if [ -n "$REGISTRY" ]; then
  echo "Pushing image to ${REGISTRY}..."
  docker push "${IMAGE}"
else
  echo "REGISTRY is not set, skipping push."
fi

echo ""
echo "Build complete!"
echo "Image: ${IMAGE}"
