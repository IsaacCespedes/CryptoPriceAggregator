import { setupMetricsServer } from './utils/metrics';
import logger from './utils/logger';
import { initKafkaConsumer, closeKafkaConsumer } from './services/kafka-consumer';
import { startServer } from './api/server';

// Flag to track if the service is shutting down
let isShuttingDown = false;
let apiServer: any;

// Initialize the service
async function initialize(): Promise<void> {
  try {
    logger.info('Starting Price Index service...');
    
    // Setup metrics server (for Prometheus)
    setupMetricsServer();
    
    // Connect to Kafka and start consuming messages
    await initKafkaConsumer();
    
    // Start the API server
    apiServer = startServer();
    
    logger.info('Price Index service initialized successfully');
  } catch (error) {
    logger.error('Error initializing Price Index service:', error);
    process.exit(1);
  }
}

// Graceful shutdown
async function shutdown(): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;
  
  logger.info('Shutting down Price Index service...');
  
  // Close API server
  if (apiServer) {
    apiServer.close(() => {
      logger.info('API server closed');
    });
  }
  
  // Close Kafka consumer
  await closeKafkaConsumer();
  
  logger.info('Price Index service shutdown complete');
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