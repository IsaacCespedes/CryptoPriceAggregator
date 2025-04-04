import { Counter, Gauge, Registry } from 'prom-client';
import express from 'express';

// Create a Registry factory
export function createMetricsRegistry() {
  return new Registry();
}

// Create standardized metrics with the registry
export function createMetrics(registry: Registry) {
  return {
    // Order book metrics
    orderBookUpdates: new Counter({
      name: 'order_book_updates_total',
      help: 'Total number of order book updates received',
      labelNames: ['exchange', 'symbol'] as const,
      registers: [registry],
    }),
    
    // WebSocket metrics
    websocketReconnects: new Counter({
      name: 'websocket_reconnects_total',
      help: 'Total number of WebSocket reconnection attempts',
      labelNames: ['exchange', 'symbol'] as const,
      registers: [registry],
    }),
    
    // Price metrics
    midPrice: new Gauge({
      name: 'exchange_mid_price',
      help: 'Current mid price calculated from order book',
      labelNames: ['exchange', 'symbol'] as const,
      registers: [registry],
    }),
    
    // Book metrics
    orderBookSize: new Gauge({
      name: 'order_book_size',
      help: 'Current size of the order book',
      labelNames: ['exchange', 'symbol', 'side'] as const,
      registers: [registry],
    }),
    
    // Exchange status
    exchangeStatus: new Gauge({
      name: 'exchange_status',
      help: 'Current status of the exchange (1=active, 0=inactive)',
      labelNames: ['exchange'] as const,
      registers: [registry],
    }),
    
    // Global price index
    globalPrice: new Gauge({
      name: 'global_price_index',
      help: 'Current global price index value',
      labelNames: ['symbol'] as const,
      registers: [registry],
    }),
    
    // Active exchanges count
    activeExchanges: new Gauge({
      name: 'active_exchanges_count',
      help: 'Number of currently active exchanges',
      registers: [registry],
    }),
  };
}

// Setup metrics server
export function setupMetricsServer(
  registry: Registry, 
  port: number,
  healthCheckHandler?: (req: express.Request, res: express.Response) => void
) {
  const app = express();
  
  // Metrics endpoint
  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', registry.contentType);
    res.end(await registry.metrics());
  });
  
  // Health check endpoint
  app.get('/health', healthCheckHandler || ((req, res) => {
    res.status(200).json({ status: 'ok', timestamp: Date.now() });
  }));
  
  // Start server
  return app.listen(port, () => {
    console.log(`Metrics server listening on port ${port}`);
  });
}