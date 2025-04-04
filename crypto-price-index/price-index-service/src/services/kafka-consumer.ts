import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import config from '../config';
import logger from '../utils/logger';
import { PriceUpdate, Heartbeat } from '../models/types';
import { processPriceUpdate, processHeartbeat } from './price-calculator';
import { counterIncrement } from '../utils/metrics';

// Create Kafka client and consumer
const kafka = new Kafka({
  clientId: 'price-index-service',
  brokers: config.kafka.brokers,
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

const consumer = kafka.consumer({ 
  groupId: config.kafka.groupId
});

// Initialize consumer
export async function initKafkaConsumer(): Promise<void> {
  try {
    await consumer.connect();
    logger.info('Connected to Kafka');
    
    // Subscribe to price updates topic
    await consumer.subscribe({ 
      topic: config.kafka.topics.priceUpdates,
      fromBeginning: false
    });
    
    // Subscribe to heartbeats topic
    await consumer.subscribe({ 
      topic: config.kafka.topics.heartbeats,
      fromBeginning: false
    });
    
    // Start consuming messages
    await consumer.run({
      eachMessage: processMessage
    });
    
    logger.info('Kafka consumer started');
  } catch (error) {
    logger.error('Failed to initialize Kafka consumer:', error);
    throw error;
  }
}

// Process each incoming message
async function processMessage({ topic, message }: EachMessagePayload): Promise<void> {
  if (!message.value) {
    logger.warn('Received empty message');
    return;
  }
  
  try {
    const data = JSON.parse(message.value.toString());
    
    if (topic === config.kafka.topics.priceUpdates) {
      // Handle price update message
      const priceUpdate = data as PriceUpdate;
      
      counterIncrement('priceUpdatesReceived', {
        exchange: priceUpdate.exchange,
        symbol: priceUpdate.symbol
      });
      
      await processPriceUpdate(priceUpdate);
    } else if (topic === config.kafka.topics.heartbeats) {
      // Handle heartbeat message
      const heartbeat = data as Heartbeat;
      await processHeartbeat(heartbeat);
    }
  } catch (error) {
    logger.error('Error processing Kafka message:', error);
  }
}

// Close Kafka consumer
export async function closeKafkaConsumer(): Promise<void> {
  try {
    await consumer.disconnect();
    logger.info('Disconnected from Kafka');
  } catch (error) {
    logger.error('Error disconnecting from Kafka:', error);
  }
}