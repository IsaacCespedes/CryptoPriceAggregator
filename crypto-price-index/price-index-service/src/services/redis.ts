import Redis from 'ioredis';
import config from '../config';
import logger from '../utils/logger';
import { GlobalPriceIndex } from '../models/types';

// Create Redis client
const redisClient = new Redis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    logger.info(`Retrying Redis connection in ${delay}ms...`);
    return delay;
  },
});

// Handle Redis events
redisClient.on('connect', () => {
  logger.info('Connected to Redis');
});

redisClient.on('error', (err) => {
  logger.error('Redis error:', err);
});

export { redisClient };

// Store global price index in Redis
export async function storeGlobalPriceIndex(
  symbol: string,
  priceIndex: GlobalPriceIndex
): Promise<void> {
  try {
    const normalizedSymbol = symbol.replace('/', '').toLowerCase();
    
    await redisClient.set(
      `global:price:${normalizedSymbol}`,
      JSON.stringify(priceIndex),
      'EX',
      Math.floor(config.priceIndex.cacheDurationMs / 1000)
    );
    
    logger.debug(`Stored global price index for ${symbol} in Redis`);
  } catch (error) {
    logger.error('Error storing global price index in Redis:', error);
    throw error;
  }
}

// Get global price index from Redis
export async function getGlobalPriceIndex(
  symbol: string
): Promise<GlobalPriceIndex | null> {
  try {
    const normalizedSymbol = symbol.replace('/', '').toLowerCase();
    
    const data = await redisClient.get(`global:price:${normalizedSymbol}`);
    
    if (!data) {
      return null;
    }
    
    return JSON.parse(data) as GlobalPriceIndex;
  } catch (error) {
    logger.error('Error getting global price index from Redis:', error);
    return null;
  }
}

// Check exchange status in Redis
export async function checkExchangeStatus(
  exchange: string
): Promise<boolean> {
  try {
    const status = await redisClient.exists(`exchange:status:${exchange}`);
    return status === 1;
  } catch (error) {
    logger.error(`Error checking status for exchange ${exchange}:`, error);
    return false;
  }
}