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
  bids: Array<[string, string]>,
  asks: Array<[string, string]>,
  lastUpdateId: number
): Promise<void> {
  try {
    const normalizedSymbol = symbol.replace('/', '').toLowerCase();
    const timestamp = Date.now();
    
    // Start a transaction
    const multi = redisClient.multi();
    
    // Clear existing order book
    multi.del(`orderbook:binance:${normalizedSymbol}:bids`);
    multi.del(`orderbook:binance:${normalizedSymbol}:asks`);
    
    // Add bids (buy orders) to sorted set
    // Score is price, value is quantity as JSON
    for (const [price, quantity] of bids) {
      if (parseFloat(quantity) > 0) {
        multi.zadd(
          `orderbook:binance:${normalizedSymbol}:bids`, 
          parseFloat(price), 
          JSON.stringify({ quantity: parseFloat(quantity), timestamp })
        );
      }
    }
    
    // Add asks (sell orders) to sorted set
    for (const [price, quantity] of asks) {
      if (parseFloat(quantity) > 0) {
        multi.zadd(
          `orderbook:binance:${normalizedSymbol}:asks`, 
          parseFloat(price), 
          JSON.stringify({ quantity: parseFloat(quantity), timestamp })
        );
      }
    }
    
    // Store metadata
    multi.set(
      `orderbook:binance:${normalizedSymbol}:metadata`, 
      JSON.stringify({
        lastUpdateId,
        timestamp,
        source: 'binance'
      })
    );
    
    // Set exchange status with TTL
    const heartbeatIntervalSec = Math.floor(config.heartbeat.intervalMs / 1000);
    multi.set(`exchange:status:binance`, "active");
    multi.expire(`exchange:status:binance`, heartbeatIntervalSec * 3);
    
    // Execute transaction
    await multi.exec();
    
    logger.debug(`Updated order book for ${symbol} (lastUpdateId: ${lastUpdateId})`);
  } catch (error) {
    logger.error('Error storing order book in Redis:', error);
    throw error;
  }
}

// Helper function to update order book with delta in Redis
export async function updateOrderBook(
  symbol: string,
  bids: Array<[string, string]>,
  asks: Array<[string, string]>,
  firstUpdateId: number,
  finalUpdateId: number
): Promise<boolean> {
  try {
    const normalizedSymbol = symbol.replace('/', '').toLowerCase();
    const timestamp = Date.now();
    
    // Get current metadata to check if update is valid
    const metadataStr = await redisClient.get(`orderbook:binance:${normalizedSymbol}:metadata`);
    if (!metadataStr) {
      logger.warn(`No metadata found for ${symbol}, cannot update order book`);
      return false;
    }
    
    const metadata = JSON.parse(metadataStr);
    const lastUpdateId = metadata.lastUpdateId;
    
    // Check if update is valid (per Binance docs)
    // U <= lastUpdateId+1 AND u >= lastUpdateId+1
    if (firstUpdateId > lastUpdateId + 1 || finalUpdateId < lastUpdateId + 1) {
      logger.warn(`Out of sequence update for ${symbol}, need to re-fetch snapshot`);
      return false;
    }
    
    // Start a transaction
    const multi = redisClient.multi();
    
    // Process bid updates
    for (const [price, quantity] of bids) {
      const priceFloat = parseFloat(price);
      const quantityFloat = parseFloat(quantity);
      
      if (quantityFloat === 0) {
        // Remove price level
        multi.zrem(`orderbook:binance:${normalizedSymbol}:bids`, price);
      } else {
        // Update price level
        multi.zadd(
          `orderbook:binance:${normalizedSymbol}:bids`, 
          priceFloat, 
          JSON.stringify({ quantity: quantityFloat, timestamp })
        );
      }
    }
    
    // Process ask updates
    for (const [price, quantity] of asks) {
      const priceFloat = parseFloat(price);
      const quantityFloat = parseFloat(quantity);
      
      if (quantityFloat === 0) {
        // Remove price level
        multi.zrem(`orderbook:binance:${normalizedSymbol}:asks`, price);
      } else {
        // Update price level
        multi.zadd(
          `orderbook:binance:${normalizedSymbol}:asks`, 
          priceFloat, 
          JSON.stringify({ quantity: quantityFloat, timestamp })
        );
      }
    }
    
    // Update metadata
    multi.set(
      `orderbook:binance:${normalizedSymbol}:metadata`, 
      JSON.stringify({
        lastUpdateId: finalUpdateId,
        timestamp,
        source: 'binance'
      })
    );
    
    // Execute transaction
    await multi.exec();
    
    logger.debug(`Applied delta update to ${symbol} order book (${finalUpdateId})`);
    return true;
  } catch (error) {
    logger.error('Error updating order book in Redis:', error);
    return false;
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
      `orderbook:binance:${normalizedSymbol}:bids`, 
      0, 0, 
      'WITHSCORES'
    );
    
    // Get lowest ask
    const asks = await redisClient.zrange(
      `orderbook:binance:${normalizedSymbol}:asks`, 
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