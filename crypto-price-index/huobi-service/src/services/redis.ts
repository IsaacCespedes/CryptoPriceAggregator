import Redis from 'ioredis';
import config from '../config';
import logger from '../utils/logger';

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

// Helper function to store order book in Redis
export async function storeOrderBook(
  symbol: string,
  bids: number[][],
  asks: number[][],
  timestamp: number
): Promise<void> {
  try {
    const normalizedSymbol = symbol.replace('/', '').toLowerCase();
    
    // Start a transaction
    const multi = redisClient.multi();
    
    // Clear existing order book
    multi.del(`orderbook:huobi:${normalizedSymbol}:bids`);
    multi.del(`orderbook:huobi:${normalizedSymbol}:asks`);
    
    // Add bids (buy orders) to sorted set
    for (const [price, quantity] of bids) {
      if (quantity > 0) {
        multi.zadd(
          `orderbook:huobi:${normalizedSymbol}:bids`, 
          price, 
          JSON.stringify({ quantity, timestamp })
        );
      }
    }
    
    // Add asks (sell orders) to sorted set
    for (const [price, quantity] of asks) {
      if (quantity > 0) {
        multi.zadd(
          `orderbook:huobi:${normalizedSymbol}:asks`, 
          price, 
          JSON.stringify({ quantity, timestamp })
        );
      }
    }
    
    // Store metadata
    multi.set(
      `orderbook:huobi:${normalizedSymbol}:metadata`, 
      JSON.stringify({
        timestamp,
        source: 'huobi'
      })
    );
    
    // Set exchange status with TTL
    const heartbeatIntervalSec = Math.floor(config.heartbeat.intervalMs / 1000);
    multi.set(`exchange:status:huobi`, "active");
    multi.expire(`exchange:status:huobi`, heartbeatIntervalSec * 3);
    
    // Execute transaction
    await multi.exec();
    
    logger.debug(`Updated order book for ${symbol}`);
  } catch (error) {
    logger.error('Error storing order book in Redis:', error);
    throw error;
  }
}

// Get the best bid and ask to calculate mid price
export async function getBestPrices(
  symbol: string
): Promise<{ bestBid: number; bestAsk: number } | null> {
  try {
    const normalizedSymbol = symbol.replace('/', '').toLowerCase();
    
    // Get highest bid (reverse order)
    const bids = await redisClient.zrevrange(
      `orderbook:huobi:${normalizedSymbol}:bids`, 
      0, 0, 
      'WITHSCORES'
    );
    
    // Get lowest ask
    const asks = await redisClient.zrange(
      `orderbook:huobi:${normalizedSymbol}:asks`, 
      0, 0, 
      'WITHSCORES'
    );
    
    if (bids.length < 2 || asks.length < 2) {
      logger.warn(`Insufficient order book data for ${symbol}`);
      return null;
    }
    
    // Extract prices (score is the price)
    const bestBid = parseFloat(bids[1]);
    const bestAsk = parseFloat(asks[1]);
    
    return { bestBid, bestAsk };
  } catch (error) {
    logger.error('Error getting best prices from Redis:', error);
    return null;
  }
}