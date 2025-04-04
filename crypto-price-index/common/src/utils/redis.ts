import Redis from 'ioredis';

// Redis key patterns
export const redisKeys = {
  orderBookBids: (exchange: string, symbol: string) => 
    `orderbook:${exchange}:${symbol.replace('/', '').toLowerCase()}:bids`,
  
  orderBookAsks: (exchange: string, symbol: string) => 
    `orderbook:${exchange}:${symbol.replace('/', '').toLowerCase()}:asks`,
  
  orderBookMetadata: (exchange: string, symbol: string) => 
    `orderbook:${exchange}:${symbol.replace('/', '').toLowerCase()}:metadata`,
  
  exchangeStatus: (exchange: string) => 
    `exchange:status:${exchange}`,
  
  globalPrice: (symbol: string) => 
    `global:price:${symbol.replace('/', '').toLowerCase()}`,
};

// Create a Redis client factory
export function createRedisClient(options: {
  host: string;
  port: number;
  password?: string;
  onError?: (err: Error) => void;
}) {
  const { host, port, password, onError } = options;
  
  const client = new Redis({
    host,
    port,
    password,
    retryStrategy: (times) => {
      const delay = Math.min(times * 50, 2000);
      console.log(`Retrying Redis connection in ${delay}ms...`);
      return delay;
    },
  });
  
  if (onError) {
    client.on('error', onError);
  }
  
  return client;
}