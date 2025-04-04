import { Counter, Gauge, Registry } from 'prom-client';
import express from 'express';
import config from '../config';
import logger from './logger';

// Create a Registry to register metrics
const register = new Registry();

// Define custom metrics
const orderBookFetches = new Counter({
  name: 'kraken_order_book_fetches_total',
  help: 'Total number of order book fetches',
  labelNames: ['symbol', 'status'] as const,
  registers: [register],
});

const apiErrors = new Counter({
  name: 'kraken_api_errors_total',
  help: 'Total number of API errors',
  labelNames: ['endpoint'] as const,
  registers: [register],
});

const midPrice = new Gauge({
  name: 'kraken_mid_price',
  help: 'Current mid price calculated from order book',
  labelNames: ['symbol'] as const,
  registers: [register],
});

const orderBookSize = new Gauge({
  name: 'kraken_order_book_size',
  help: 'Current size of the order book',
  labelNames: ['symbol', 'side'] as const,
  registers: [register],
});

// Helper functions to increment/set metrics
export const counterIncrement = (name: string, labels: Record<string, string>) => {
  switch(name) {
    case 'orderBookFetches':
      orderBookFetches.inc(labels);
      break;
    case 'apiErrors':
      apiErrors.inc(labels);
      break;
    default:
      logger.warn(`Unknown counter: ${name}`);
  }
};

export const gaugeSet = (name: string, value: number, labels: Record<string, string>) => {
  switch(name) {
    case 'midPrice':
      midPrice.set(labels, value);
      break;
    case 'orderBookSize':
      orderBookSize.set(labels, value);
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