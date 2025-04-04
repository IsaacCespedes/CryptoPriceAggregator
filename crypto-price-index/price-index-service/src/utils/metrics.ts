import { Counter, Gauge, Registry } from 'prom-client';
import express from 'express';
import config from '../config';
import logger from './logger';

// Create a Registry to register metrics
const register = new Registry();

// Define custom metrics
const priceUpdatesReceived = new Counter({
  name: 'price_updates_received_total',
  help: 'Total number of price updates received',
  labelNames: ['exchange', 'symbol'] as const,
  registers: [register],
});

const staleDataEvents = new Counter({
  name: 'stale_data_events_total',
  help: 'Total number of stale data events detected',
  labelNames: ['exchange'] as const,
  registers: [register],
});

const globalPriceCalculations = new Counter({
  name: 'global_price_calculations_total',
  help: 'Total number of global price calculations performed',
  labelNames: ['status'] as const,
  registers: [register],
});

const apiRequests = new Counter({
  name: 'api_requests_total',
  help: 'Total number of API requests received',
  labelNames: ['endpoint', 'method', 'status_code'] as const,
  registers: [register],
});

const exchangePrice = new Gauge({
  name: 'exchange_latest_price',
  help: 'Latest price from each exchange',
  labelNames: ['exchange', 'symbol'] as const,
  registers: [register],
});

const globalPrice = new Gauge({
  name: 'global_price_index',
  help: 'Current global price index value',
  labelNames: ['symbol'] as const,
  registers: [register],
});

const activeExchanges = new Gauge({
  name: 'active_exchanges',
  help: 'Number of currently active exchanges',
  registers: [register],
});

// Helper functions to increment/set metrics
export const counterIncrement = (name: string, labels: Record<string, string>) => {
  switch(name) {
    case 'priceUpdatesReceived':
      priceUpdatesReceived.inc(labels);
      break;
    case 'staleDataEvents':
      staleDataEvents.inc(labels);
      break;
    case 'globalPriceCalculations':
      globalPriceCalculations.inc(labels);
      break;
    case 'apiRequests':
      apiRequests.inc(labels);
      break;
    default:
      logger.warn(`Unknown counter: ${name}`);
  }
};

export const gaugeSet = (name: string, value: number, labels: Record<string, string> = {}) => {
  switch(name) {
    case 'exchangePrice':
      exchangePrice.set(labels, value);
      break;
    case 'globalPrice':
      globalPrice.set(labels, value);
      break;
    case 'activeExchanges':
      activeExchanges.set(value);
      break;
    default:
      logger.warn(`Unknown gauge: ${name}`);
  }
};

// Setup metrics server
export const setupMetricsServer = () => {
  const app = express();
  
  // Metrics endpoint
  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });
  
  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: Date.now() });
  });
  
  // Start server
  app.listen(config.metrics.port, () => {
    logger.info(`Metrics server listening on port ${config.metrics.port}`);
  });
};