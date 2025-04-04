import { setupMetricsServer } from './utils/metrics';
import logger from './utils/logger';
import { initKafka, publishHeartbeat, closeKafka } from './services/kafka';
import { 
  fetchOrderBookSnapshot, 
  setupWebSocket, 
  closeWebSocket 
} from './services/orderbook';
import config from './config';

// Flag to track if the service is shutting down
let isShuttingDown = false;

// Initialize the service
async function initialize(): Promise<void> {
  try {
    logger.info('Starting Binance service...');
    
    // Setup metrics server (for Prometheus)
    setupMetricsServer();
    
    // Connect to Kafka
    await initKafka();
    
    // Fetch initial order book snapshot
    const success = await fetchOrderBookSnapshot();
    if (!success) {
      logger.error('Failed to fetch initial order book snapshot, retrying in 5 seconds...');
      setTimeout(initialize, 5000);
      return;
    }
    
    // Setup WebSocket for real-time order book updates
    setupWebSocket();
    
    // Start heartbeat publisher
    startHeartbeatPublisher();
    
    logger.info('Binance service initialized successfully');
  } catch (error) {
    logger.error('Error initializing Binance service:', error);
    process.exit(1);
  }
}

// Start periodic heartbeat publisher
function startHeartbeatPublisher(): void {
  const intervalId = setInterval(() => {
    if (isShuttingDown) {
      clearInterval(intervalId);
      return;
    }
    
    publishHeartbeat().catch((err: Error) => {
      logger.error('Error publishing heartbeat:', err);
    });
  }, config.heartbeat.intervalMs);
  
  logger.info(`Heartbeat publisher started, interval: ${config.heartbeat.intervalMs}ms`);
}

// Graceful shutdown
async function shutdown(): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;
  
  logger.info('Shutting down Binance service...');
  
  // Close WebSocket
  closeWebSocket();
  
  // Close Kafka connection
  await closeKafka();
  
  logger.info('Binance service shutdown complete');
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