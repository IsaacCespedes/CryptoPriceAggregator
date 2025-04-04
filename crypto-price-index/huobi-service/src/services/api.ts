import axios from 'axios';
import config from '../config';
import logger from '../utils/logger';
import { counterIncrement } from '../utils/metrics';
import { HuobiOrderBookResponse } from '../models/types';

// Format symbol for Huobi API
// BTC/USDT -> btcusdt
function formatSymbolForHuobi(symbol: string): string {
  // Huobi uses lowercase with no separator
  return symbol.replace('/', '').toLowerCase();
}

// Fetch order book from Huobi API
export async function fetchOrderBook(symbol: string): Promise<HuobiOrderBookResponse> {
  try {
    const huobiSymbol = formatSymbolForHuobi(symbol);
    logger.info(`Fetching order book for ${huobiSymbol} from Huobi API`);
    
    const response = await axios.get<HuobiOrderBookResponse>(
      `${config.huobi.apiUrl}/market/depth`, {
        params: {
          symbol: huobiSymbol,
          type: 'step0',  // Highest precision
        },
        timeout: config.huobi.timeout
      }
    );

    // Check for errors in the Huobi response
    if (response.data.status !== 'ok') {
      throw new Error(`Huobi API error: ${response.data.status}`);
    }
    
    counterIncrement('orderBookFetches', { 
      symbol: symbol, 
      status: 'success' 
    });
    
    return response.data;
  } catch (error) {
    logger.error('Error fetching order book from Huobi:', error);
    
    counterIncrement('orderBookFetches', { 
      symbol: symbol, 
      status: 'error' 
    });
    
    counterIncrement('apiErrors', { 
      endpoint: 'depth' 
    });
    
    throw error;
  }
}