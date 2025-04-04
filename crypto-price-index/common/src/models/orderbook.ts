export interface OrderBookEntry {
  price: number;
  quantity: number;
}

export interface OrderBook {
  exchange: string;
  symbol: string;
  lastUpdateId: number;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  timestamp: number;
}

export interface OrderBookMetadata {
  exchange: string;
  symbol: string;
  lastUpdateId: number;
  timestamp: number;
  updateCount?: number;
}