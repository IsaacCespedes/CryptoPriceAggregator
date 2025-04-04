import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../.env') });

interface ExchangeWeights {
  [exchange: string]: number;
}

interface Config {
  server: {
    port: number;
  };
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
    groupId: string;
  };
  priceIndex: {
    minRequiredExchanges: number;
    dataStalenessMs: number;
    cacheDurationMs: number;
    exchangeWeights: ExchangeWeights;
  };
  logging: {
    level: string;
  };
  metrics: {
    port: number;
  };
}

const config: Config = {
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
  },
  
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  
  kafka: {
    brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    topics: {
      priceUpdates: process.env.KAFKA_TOPICS_PRICE_UPDATES || 'exchange.price.updates',
      heartbeats: process.env.KAFKA_TOPICS_HEARTBEATS || 'exchange.heartbeats',
    },
    groupId: process.env.KAFKA_GROUP_ID || 'price-index-group',
  },
  
  priceIndex: {
    minRequiredExchanges: parseInt(process.env.MIN_REQUIRED_EXCHANGES || '2', 10),
    dataStalenessMs: parseInt(process.env.DATA_STALENESS_MS || '60000', 10),
    cacheDurationMs: parseInt(process.env.PRICE_CACHE_DURATION_MS || '5000', 10),
    exchangeWeights: process.env.EXCHANGE_WEIGHTS 
      ? JSON.parse(process.env.EXCHANGE_WEIGHTS) 
      : { binance: 1.0, kraken: 1.0, huobi: 1.0 },
  },
  
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
  
  metrics: {
    port: parseInt(process.env.METRICS_PORT || '8080', 10),
  },
};

export default config;