import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../.env') });

interface Config {
  redis: {
    host: string;
    port: number;
    password?: string;
  };
  kafka: {
    brokers: string[];
    topics: {
      priceUpdates: string;
      heartbeats: string;
    };
  };
  binance: {
    apiUrl: string;
    wsUrl: string;
    reconnectInterval: number;
  };
  trading: {
    symbol: string;
    depth: number;
  };
  heartbeat: {
    intervalMs: number;
  };
  logging: {
    level: string;
  };
  metrics: {
    port: number;
  };
}

const config: Config = {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  
  kafka: {
    brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    topics: {
      priceUpdates: process.env.KAFKA_TOPIC_PRICE_UPDATES || 'exchange.price.updates',
      heartbeats: process.env.KAFKA_TOPIC_HEARTBEATS || 'exchange.heartbeats',
    },
  },
  
  binance: {
    apiUrl: process.env.BINANCE_API_URL || 'https://api.binance.com',
    wsUrl: process.env.BINANCE_WS_URL || 'wss://stream.binance.com:9443/ws',
    reconnectInterval: parseInt(process.env.RECONNECT_INTERVAL_MS || '5000', 10),
  },
  
  trading: {
    symbol: process.env.TRADING_SYMBOL || 'BTC/USDT',
    depth: parseInt(process.env.ORDER_BOOK_DEPTH || '100', 10),
  },
  
  heartbeat: {
    intervalMs: parseInt(process.env.HEARTBEAT_INTERVAL_MS || '5000', 10),
  },
  
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
  
  metrics: {
    port: parseInt(process.env.METRICS_PORT || '8080', 10),
  },
};

export default config;