import { storeOrderBook, getBestPrices } from './redis';
import { fetchOrderBook } from './api';
import { publishMidPrice } from './kafka';
import config from '../config';
import logger from '../utils/logger';
import { gaugeSet } from '../utils/metrics';
import { KrakenOrderBookResponse } from '../models/types';

// Fetch and process order book
export async function fetchAndProcessOrderBook(): Promise<boolean> {
  try {
    const symbol = config.trading.symbol;
    
    // Fetch order book from API
    const response = await fetchOrderBook(symbol);
    
    // Get the result data for our pair
    const krakenSymbol = symbol.replace('/', '').replace('BTC', 'XBT');
    const pairData = response.result[Object.keys(response.result)[0]];
    
    if (!pairData) {
      logger.error(`No data returned for ${krakenSymbol}`);
      return false;
    }
    
    // Update metrics
    gaugeSet('orderBookSize', pairData.bids.length, { 
      symbol: symbol, 
      side: 'bids' 
    });
    
    gaugeSet('orderBookSize', pairData.asks.length, { 
      symbol: symbol, 
      side: 'asks' 
    });
    
    // Store in Redis
    await storeOrderBook(
      symbol,
      pairData.bids,
      pairData.asks
    );
    
    // Calculate and publish mid price
    await calculateAndPublishMidPrice();
    
    return true;
  } catch (error) {
    logger.error('Error processing order book:', error);
    return false;
  }
}

// Calculate mid price and publish to Kafka
export async function calculateAndPublishMidPrice(): Promise<number | null> {
  try {
    const prices = await getBestPrices(config.trading.symbol);
    
    if (!prices) {
      logger.warn('Could not get best prices to calculate mid price');
      return null;
    }
    
    const { bestBid, bestAsk } = prices;
    const midPrice = (bestBid + bestAsk) / 2;
    
    // Update metric
    gaugeSet('midPrice', midPrice, { symbol: config.trading.symbol });
    
    // Publish to Kafka
    await publishMidPrice(config.trading.symbol, midPrice);
    
    return midPrice;
  } catch (error) {
    logger.error('Error calculating mid price:', error);
    return null;
  }
}