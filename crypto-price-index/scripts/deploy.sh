#!/bin/bash

set -e

# Define variables
REGISTRY="your-registry"
TAG="latest"

# Replace variables in files
find k8s -type f -name "*.yaml" -exec sed -i "s|\${REGISTRY}|$REGISTRY|g" {} \;
find k8s -type f -name "*.yaml" -exec sed -i "s|\${TAG}|$TAG|g" {} \;

# Create namespace and infrastructure
kubectl apply -f k8s/base/namespace.yaml
kubectl apply -f k8s/base/redis.yaml
kubectl apply -f k8s/base/zookeeper.yaml
kubectl apply -f k8s/base/kafka.yaml

# Wait for infrastructure to be ready
echo "Waiting for infrastructure to be ready..."
sleep 30

# Deploy exchange services
kubectl apply -f k8s/binance-service/
kubectl apply -f k8s/kraken-service/
kubectl apply -f k8s/huobi-service/

# Wait for exchange services to be ready
echo "Waiting for exchange services to be ready..."
sleep 30

# Deploy price index service
kubectl apply -f k8s/price-index-service/

echo "Deployment completed!"