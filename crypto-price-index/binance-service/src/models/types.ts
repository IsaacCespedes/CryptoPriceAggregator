export interface OrderBookEntry {
  price: number;
  quantity: number;
}

export interface OrderBook {
  lastUpdateId: number;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  timestamp: number;
}

export interface BinanceOrderBookSnapshot {
  lastUpdateId: number;
  bids: string[][];
  asks: string[][];
}

export interface BinanceOrderBookUpdate {
  e: string;        // Event type
  E: number;        // Event time
  s: string;        // Symbol
  U: number;        // First update ID in event
  u: number;        // Final update ID in event
  b: string[][];    // Bids to be updated
  a: string[][];    // Asks to be updated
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