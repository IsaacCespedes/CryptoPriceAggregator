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

export interface ExchangePrice {
  exchange: string;
  price: number;
  weight: number;
  timestamp: number;
}

export interface GlobalPriceIndex {
  symbol: string;
  price: number;
  numExchanges: number;
  exchanges: string[];
  timestamp: number;
  details?: ExchangePrice[];
}

export interface ErrorResponse {
  status: number;
  code: string;
  message: string;
}