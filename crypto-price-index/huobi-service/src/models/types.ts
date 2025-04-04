export interface OrderBookEntry {
  price: number;
  quantity: number;
}

export interface OrderBook {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  timestamp: number;
}

export interface HuobiOrderBookResponse {
  status: string;
  ch: string;
  ts: number;
  tick: {
    bids: number[][];
    asks: number[][];
    ts: number;
    version: number;
  };
}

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