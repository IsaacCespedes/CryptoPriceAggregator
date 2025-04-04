import config from '../config';
import logger from '../utils/logger';
import { storeGlobalPriceIndex } from './redis';
import { 
  PriceUpdate, 
  Heartbeat, 
  ExchangePrice, 
  GlobalPriceIndex 
} from '../models/types';
import { counterIncrement, gaugeSet } from '../utils/metrics';

// Store for latest prices from each exchange
const latestPrices = new Map<string, Map<string, PriceUpdate>>();

// Process a price update from an exchange
export async function processPriceUpdate(update: PriceUpdate): Promise<void> {
  // Get or create map for this symbol
  if (!latestPrices.has(update.symbol)) {
    latestPrices.set(update.symbol, new Map<string, PriceUpdate>());
  }
  
  // Store the update
  const symbolPrices = latestPrices.get(update.symbol)!;
  symbolPrices.set(update.exchange, update);
  
  // Update metrics
  gaugeSet('exchangePrice', update.price, {
    exchange: update.exchange,
    symbol: update.symbol
  });
  
  logger.debug(`Received price update from ${update.exchange} for ${update.symbol}: ${update.price}`);
  
  // Calculate and store the new global price index
  await calculateGlobalPriceIndex(update.symbol);
}

// Process a heartbeat from an exchange
export async function processHeartbeat(heartbeat: Heartbeat): Promise<void> {
  // Nothing to do with heartbeats in this service
  // They're handled by the exchange services to set TTL keys in Redis
  logger.debug(`Received heartbeat from ${heartbeat.exchange}`);
}

// Calculate the global price index for a symbol
export async function calculateGlobalPriceIndex(symbol: string): Promise<GlobalPriceIndex | null> {
  try {
    if (!latestPrices.has(symbol)) {
      logger.warn(`No price data available for ${symbol}`);
      counterIncrement('globalPriceCalculations', { status: 'no_data' });
      return null;
    }
    
    const symbolPrices = latestPrices.get(symbol)!;
    const now = Date.now();
    const validPrices: ExchangePrice[] = [];
    
    // Filter for valid prices
    for (const [exchange, priceUpdate] of symbolPrices.entries()) {
      // Check if the data is stale
      const age = now - priceUpdate.timestamp;
      
      if (age > config.priceIndex.dataStalenessMs) {
        logger.warn(`Stale price data from ${exchange} for ${symbol}: ${age}ms old`);
        counterIncrement('staleDataEvents', { exchange });
        continue;
      }
      
      // Get weight for this exchange
      const weight = config.priceIndex.exchangeWeights[exchange] || 1.0;
      
      // Add to valid prices
      validPrices.push({
        exchange,
        price: priceUpdate.price,
        weight,
        timestamp: priceUpdate.timestamp
      });
    }
    
    // Check if we have enough exchanges
    if (validPrices.length < config.priceIndex.minRequiredExchanges) {
      logger.warn(`Not enough valid exchanges for ${symbol}: ${validPrices.length}/${config.priceIndex.minRequiredExchanges}`);
      counterIncrement('globalPriceCalculations', { status: 'insufficient_exchanges' });
      return null;
    }
    
    // Calculate the weighted average
    const totalWeight = validPrices.reduce((sum, data) => sum + data.weight, 0);
    
    const globalPrice = validPrices.reduce(
      (sum, data) => sum + (data.price * data.weight), 
      0
    ) / totalWeight;
    
    // Create the global price index
    const globalIndex: GlobalPriceIndex = {
      symbol,
      price: globalPrice,
      numExchanges: validPrices.length,
      exchanges: validPrices.map(p => p.exchange),
      timestamp: now,
      details: validPrices
    };
    
    // Store in Redis
    await storeGlobalPriceIndex(symbol, globalIndex);
    
    // Update metrics
    gaugeSet('globalPrice', globalPrice, { symbol });
    gaugeSet('activeExchanges', validPrices.length);
    
    logger.info(`Updated global price for ${symbol}: ${globalPrice} (${validPrices.length} exchanges)`);
    counterIncrement('globalPriceCalculations', { status: 'success' });
    
    return globalIndex;
  } catch (error) {
    logger.error(`Error calculating global price index for ${symbol}:`, error);
    counterIncrement('globalPriceCalculations', { status: 'error' });
    return null;
  }
}

// Get all symbols that have price data
export function getAllSymbols(): string[] {
  return Array.from(latestPrices.keys());
}