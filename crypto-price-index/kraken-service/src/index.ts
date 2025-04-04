import { setupMetricsServer } from './utils/metrics';
import logger from './utils/logger';
import { initKafka, publishHeartbeat, closeKafka } from './services/kafka';
import { fetchAndProcessOrderBook } from './services/orderbook';
import config from './config';

// Flag to track if the service is shutting down
let isShuttingDown = false;
let fetchInterval: NodeJS.Timeout;
let heartbeatInterval: NodeJS.Timeout;

// Initialize the service
async function initialize(): Promise<void> {
  try {
    logger.info('Starting Kraken service...');
    
    // Setup metrics server (for Prometheus)
    setupMetricsServer();
    
    // Connect to Kafka
    await initKafka();
    
    // Fetch initial order book
    const success = await fetchAndProcessOrderBook();
    if (!success) {
      logger.error('Failed to fetch initial order book, retrying in 5 seconds...');
      setTimeout(initialize, 5000);
      return;
    }
    
    // Start periodic order book fetching
    startOrderBookFetcher();
    
    // Start heartbeat publisher
    startHeartbeatPublisher();
    
    logger.info('Kraken service initialized successfully');
  } catch (error) {
    logger.error('Error initializing Kraken service:', error);
    process.exit(1);
  }
}

// Start periodic order book fetcher
function startOrderBookFetcher(): void {
  fetchInterval = setInterval(() => {
    if (isShuttingDown) {
      clearInterval(fetchInterval);
      return;
    }
    
    fetchAndProcessOrderBook().catch(err => {
      logger.error('Error fetching order book:', err);
    });
  }, config.trading.refreshInterval);
  
  logger.info(`Order book fetcher started, interval: ${config.trading.refreshInterval}ms`);
}

// Start periodic heartbeat publisher
function startHeartbeatPublisher(): void {
  heartbeatInterval = setInterval(() => {
    if (isShuttingDown) {
      clearInterval(heartbeatInterval);
      return;
    }
    
    publishHeartbeat().catch(err => {
      logger.error('Error publishing heartbeat:', err);
    });
  }, config.heartbeat.intervalMs);
  
  logger.info(`Heartbeat publisher started, interval: ${config.heartbeat.intervalMs}ms`);
}

// Graceful shutdown
async function shutdown(): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;
  
  logger.info('Shutting down Kraken service...');
  
  // Clear intervals
  clearInterval(fetchInterval);
  clearInterval(heartbeatInterval);
  
  // Close Kafka connection
  await closeKafka();
  
  logger.info('Kraken service shutdown complete');
  process.exit(0);
}

// Handle process signals
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  shutdown().catch(err => {
    logger.error('Error during shutdown after uncaught exception:', err);
    process.exit(1);
  });
});

// Start the service
initialize().catch(error => {
  logger.error('Failed to initialize service:', error);
  process.exit(1);
});