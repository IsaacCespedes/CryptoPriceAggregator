export interface OrderBookEntry {
  price: number;
  quantity: number;
}

export interface OrderBook {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  timestamp: number;
}

export interface KrakenOrderBookResponse {
  error: string[];
  result: {
    [pair: string]: {
      asks: Array<[string, string, number]>;
      bids: Array<[string, string, number]>;
    }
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