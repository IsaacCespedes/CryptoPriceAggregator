# Crypto Price Index Aggregator

A microservices-based application that creates a **global price index for BTC/USDT** by aggregating real-time orderbook data from multiple cryptocurrency exchanges and computing a fair mid-price across all exchanges.

## 🎯 Purpose

This system is designed for **market makers** who need:
- Real-time global price index for BTC/USDT
- Fair mid-price calculation across multiple exchanges
- Scalable architecture to easily add new exchanges
- High availability and monitoring

## 🏗️ Architecture

### Microservices Components

1. **Exchange Services** (3 separate services):
   - **Binance Service**: Uses WebSocket streams for real-time orderbook data
   - **Kraken Service**: Uses REST API to fetch orderbook data  
   - **Huobi Service**: Uses REST API to fetch orderbook data

2. **Price Index Service**: Main API service that aggregates data from all exchanges

3. **Infrastructure Services**:
   - **Redis**: Stores orderbook data in sorted sets
   - **Kafka**: Message streaming for real-time data flow
   - **Monitoring**: Prometheus + Grafana for metrics and dashboards

### Data Flow
1. Each exchange service fetches orderbook data from their respective APIs
2. Data is stored in Redis as sorted sets for fast access
3. Exchange services publish price updates to Kafka topics
4. Price Index service consumes these updates and calculates global price index
5. REST API exposes the aggregated price data

## 🚀 Quick Start

```bash
docker-compose up -d
```

Then ping the API:
```
http://localhost:3000/api/v1/price?details=true
```

## 📊 API Endpoints

- `GET /api/v1/price?details=true` - Get global BTC/USDT price index
- `GET /health` - Health check endpoint

### Example Response
```json
{
  "success": true,
  "data": {
    "symbol": "BTC/USDT",
    "globalPrice": 48256.78,
    "exchanges": [
      {
        "exchange": "binance",
        "price": 48260.50,
        "timestamp": 1648644821456
      },
      {
        "exchange": "kraken", 
        "price": 48250.20,
        "timestamp": 1648644821432
      },
      {
        "exchange": "huobi",
        "price": 48259.65,
        "timestamp": 1648644821478
      }
    ],
    "timestamp": 1648644821500
  }
}
```

## 🛠️ Technology Stack

- **Node.js + TypeScript**
- **Express.js** for REST API
- **Redis** for data storage
- **Kafka** for message streaming
- **WebSockets** for real-time Binance data
- **Docker** for containerization
- **Kubernetes** for orchestration
- **Prometheus + Grafana** for monitoring

## 🧪 Testing

### Stress Testing
```bash
cd stress-test
npm install
node stress-test.js
```

### Resilience Testing
```bash
cd scripts
chmod +x ./resilience-test.sh 
./resilience-test.sh
```

## 📈 Monitoring

- **Prometheus**: Metrics collection (http://localhost:9090)
- **Grafana**: Dashboards (http://localhost:3001)
- **Kafdrop**: Kafka UI (http://localhost:9000)

## 🚧 TODO

- [ ] Complete K8s and Tilt setup
- [ ] Build Monitoring (Grafana, Prometheus)
- [ ] Unit and integration tests