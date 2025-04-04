#!/bin/bash

echo "=== RESILIENCE TEST ==="
echo "Testing system behavior when exchange services fail"

# Function to call the API and check if it's working
check_api() {
  response=$(curl -s http://localhost:3000/api/v1/price)
  if [[ $response == *"success"* ]]; then
    echo "API is working: $response"
    return 0
  else
    echo "API ERROR: $response"
    return 1
  fi
}

# Initial check
echo "1. Initial system state:"
check_api

# Stop one exchange service
echo -e "\n2. Stopping Huobi service..."
if [[ -n $(kubectl get pods -n crypto-price-index | grep huobi) ]]; then
  kubectl scale deployment huobi-service -n crypto-price-index --replicas=0
  sleep 10
  echo "Checking API after Huobi service is down:"
  check_api
else
  docker-compose stop huobi-service
  sleep 10
  echo "Checking API after Huobi service is down:"
  check_api
fi

# Stop another exchange service
echo -e "\n3. Stopping Kraken service (only Binance remains)..."
if [[ -n $(kubectl get pods -n crypto-price-index | grep kraken) ]]; then
  kubectl scale deployment kraken-service -n crypto-price-index --replicas=0
  sleep 10
  echo "Checking API with only Binance service running:"
  check_api
else
  docker-compose stop kraken-service
  sleep 10
  echo "Checking API with only Binance service running:"
  check_api
fi

# Restart all services
echo -e "\n4. Restarting all exchange services..."
if [[ -n $(kubectl get pods -n crypto-price-index) ]]; then
  kubectl scale deployment huobi-service -n crypto-price-index --replicas=1
  kubectl scale deployment kraken-service -n crypto-price-index --replicas=1
  sleep 20
  echo "Checking API after restoring all services:"
  check_api
else
  docker-compose start huobi-service kraken-service
  sleep 20
  echo "Checking API after restoring all services:"
  check_api
fi

echo -e "\n=== RESILIENCE TEST COMPLETED ==="