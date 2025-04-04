import { storeOrderBook, getBestPrices } from './redis';
import { fetchOrderBook } from './api';
import { publishMidPrice } from './kafka';
import config from '../config';
import logger from '../utils/logger';
import { gaugeSet } from '../utils/metrics';

// Fetch and process order book
export async function fetchAndProcessOrderBook(): Promise<boolean> {
  try {
    const symbol = config.trading.symbol;
    
    // Fetch order book from API
    const response = await fetchOrderBook(symbol);
    
    // Get the data
    const { bids, asks } = response.tick;
    const timestamp = response.ts;
    
    // Update metrics
    gaugeSet('orderBookSize', bids.length, { 
      symbol: symbol, 
      side: 'bids' 
    });
    
    gaugeSet('orderBookSize', asks.length, { 
      symbol: symbol, 
      side: 'asks' 
    });
    
    // Store in Redis
    await storeOrderBook(
      symbol,
      bids,
      asks,
      timestamp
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