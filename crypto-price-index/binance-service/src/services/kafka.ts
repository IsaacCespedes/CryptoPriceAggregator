
import { Kafka, Producer } from 'kafkajs';
import config from '../config';
import logger from '../utils/logger';
import { PriceUpdate, Heartbeat } from '../models/types';

// Create Kafka client and producer
const kafka = new Kafka({
  clientId: 'binance-service',
  brokers: config.kafka.brokers,
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

const producer = kafka.producer();
let isConnected = false;

// Initialize producer
export async function initKafka(): Promise<void> {
  try {
    await producer.connect();
    isConnected = true;
    logger.info('Connected to Kafka');
  } catch (error) {
    logger.error('Failed to connect to Kafka:', error);
    throw error;
  }
}

// Publish mid price to Kafka
export async function publishMidPrice(
  symbol: string,
  price: number
): Promise<void> {
  if (!isConnected) {
    logger.warn('Kafka not connected, skipping price publish');
    return;
  }
  
  try {
    const normalizedSymbol = symbol.replace('/', '');
    const timestamp = Date.now();
    
    const priceUpdate: PriceUpdate = {
      exchange: 'binance',
      symbol: symbol,
      price: price,
      timestamp: timestamp,
      status: 'active'
    };
    
    await producer.send({
      topic: config.kafka.topics.priceUpdates,
      messages: [
        { 
          key: `binance-${normalizedSymbol}`,
          value: JSON.stringify(priceUpdate)
        }
      ]
    });
    
    logger.debug(`Published ${symbol} mid price to Kafka: ${price}`);
  } catch (error) {
    logger.error('Error publishing price to Kafka:', error);
  }
}

// Publish heartbeat to Kafka
export async function publishHeartbeat(): Promise<void> {
  if (!isConnected) {
    logger.warn('Kafka not connected, skipping heartbeat');
    return;
  }
  
  try {
    const timestamp = Date.now();
    
    const heartbeat: Heartbeat = {
      exchange: 'binance',
      timestamp: timestamp,
      status: 'active'
    };
    
    await producer.send({
      topic: config.kafka.topics.heartbeats,
      messages: [
        { 
          key: 'binance',
          value: JSON.stringify(heartbeat)
        }
      ]
    });
    
    logger.debug('Published heartbeat to Kafka');
  } catch (error) {
    logger.error('Error publishing heartbeat to Kafka:', error);
  }
}

// Close Kafka connection
export async function closeKafka(): Promise<void> {
  try {
    await producer.disconnect();
    isConnected = false;
    logger.info('Disconnected from Kafka');
  } catch (error) {
    logger.error('Error disconnecting from Kafka:', error);
  }
}