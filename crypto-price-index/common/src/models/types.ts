export interface PriceUpdate {
  exchange: string;
  symbol: string;
  price: number;
  timestamp: number;
  status: 'active' | 'degraded' | 'offline';
}

export interface Heartbeat {
  exchange: string;
  timestamp: number;
  status: 'active' | 'degraded' | 'offline';
}

export interface ExchangeStatus {
  exchange: string;
  isActive: boolean;
  lastUpdated: number;
}

export interface GlobalPriceIndex {
  symbol: string;
  price: number;
  numExchanges: number;
  exchanges: string[];
  timestamp: number;
}

export interface RedisKeys {
  orderBookBids: (exchange: string, symbol: string) => string;
  orderBookAsks: (exchange: string, symbol: string) => string;
  orderBookMetadata: (exchange: string, symbol: string) => string;
  exchangeStatus: (exchange: string) => string;
  globalPrice: (symbol: string) => string;
}