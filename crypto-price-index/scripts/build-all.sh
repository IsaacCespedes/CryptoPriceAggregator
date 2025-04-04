#!/bin/bash

# Build all services
docker build -t crypto-price-index/binance-service:latest ./binance-service
docker build -t crypto-price-index/kraken-service:latest ./kraken-service
docker build -t crypto-price-index/price-index-service:latest ./price-index-service

