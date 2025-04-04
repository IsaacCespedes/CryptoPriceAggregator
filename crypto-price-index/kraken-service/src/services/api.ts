import axios from 'axios';
import config from '../config';
import logger from '../utils/logger';
import { counterIncrement } from '../utils/metrics';
import { KrakenOrderBookResponse } from '../models/types';

// Format symbol for Kraken API
// BTC/USDT -> XBTUSDT
function formatSymbolForKraken(symbol: string): string {
  // Kraken uses XBT instead of BTC for Bitcoin
  const normalized = symbol.replace('/', '').replace('BTC', 'XBT');
  return normalized;
}

// Fetch order book from Kraken API
export async function fetchOrderBook(symbol: string): Promise<KrakenOrderBookResponse> {
  try {
    const krakenSymbol = formatSymbolForKraken(symbol);
    logger.info(`Fetching order book for ${krakenSymbol} from Kraken API`);
    
    const response = await axios.get<KrakenOrderBookResponse>(
      `${config.kraken.apiUrl}/0/public/Depth`, {
        params: {
          pair: krakenSymbol,
          count: config.trading.depth
        },
        timeout: config.kraken.timeout
      }
    );
    
    // Check for errors in the Kraken response
    if (response.data.error && response.data.error.length > 0) {
      throw new Error(`Kraken API error: ${response.data.error.join(', ')}`);
    }
    
    counterIncrement('orderBookFetches', { 
      symbol: symbol, 
      status: 'success' 
    });
    
    return response.data;
  } catch (error) {
    logger.error('Error fetching order book from Kraken:', error);
    
    counterIncrement('orderBookFetches', { 
      symbol: symbol, 
      status: 'error' 
    });
    
    counterIncrement('apiErrors', { 
      endpoint: 'Depth' 
    });
    
    throw error;
  }
}