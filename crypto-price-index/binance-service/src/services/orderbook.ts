import axios from 'axios';
import WebSocket from 'ws';
import config from '../config';
import logger from '../utils/logger';
import { counterIncrement, gaugeSet } from '../utils/metrics';
import { 
  storeOrderBook, 
  updateOrderBook, 
  getBestPrices
} from './redis';
import { publishMidPrice } from './kafka';
import { BinanceOrderBookSnapshot, BinanceOrderBookUpdate } from '../models/types';

// Buffer for websocket updates received before snapshot
let updateBuffer: BinanceOrderBookUpdate[] = [];
// Flag to track if we have initialized our order book
let isInitialized = false;
// WebSocket connection
let ws: WebSocket | null = null;
// Symbol we're tracking
const symbol = config.trading.symbol.replace('/', '').toUpperCase();

// Fetch initial order book snapshot from REST API
export async function fetchOrderBookSnapshot(): Promise<boolean> {
  try {
    logger.info(`Fetching order book snapshot for ${symbol}...`);
    
    const response = await axios.get<BinanceOrderBookSnapshot>(
      `${config.binance.apiUrl}/api/v3/depth`, {
        params: {
          symbol: symbol,
          limit: config.trading.depth
        },
        timeout: 10000
      }
    );
    
    const data = response.data;
    
    // Store in Redis
    await storeOrderBook(
      config.trading.symbol,
      data.bids as Array<[string, string]>,
      data.asks as Array<[string, string]>,
      data.lastUpdateId
    );
    
    // Update metrics
    counterIncrement('orderBookSnapshotFetches', { 
      symbol: config.trading.symbol, 
      status: 'success' 
    });
    
    gaugeSet('orderBookSize', data.bids.length, { 
      symbol: config.trading.symbol, 
      side: 'bids' 
    });
    
    gaugeSet('orderBookSize', data.asks.length, { 
      symbol: config.trading.symbol, 
      side: 'asks' 
    });
    
    // Process any buffered updates
    logger.info(`Processing ${updateBuffer.length} buffered updates`);
    
    for (const update of updateBuffer) {
      if (update.u > data.lastUpdateId) {
        await processOrderBookUpdate(update);
      }
    }
    
    // Clear buffer and mark as initialized
    updateBuffer = [];
    isInitialized = true;
    
    // Calculate and publish initial mid price
    await calculateAndPublishMidPrice();
    
    logger.info(`Order book snapshot initialized for ${symbol}`);
    return true;
  } catch (error) {
    logger.error('Error fetching order book snapshot:', error);
    
    counterIncrement('orderBookSnapshotFetches', { 
      symbol: config.trading.symbol, 
      status: 'error' 
    });
    
    return false;
  }
}

// Process order book update from WebSocket
async function processOrderBookUpdate(update: BinanceOrderBookUpdate): Promise<void> {
  try {
    // If not initialized yet, buffer the update
    if (!isInitialized) {
      updateBuffer.push(update);
      return;
    }
    
    counterIncrement('orderBookUpdates', { symbol: config.trading.symbol });
    
    // Update order book in Redis
    const success = await updateOrderBook(
      config.trading.symbol,
      update.b as Array<[string, string]>,
      update.a as Array<[string, string]>,
      update.U,
      update.u
    );
    
    // If update failed (out of sequence), re-fetch snapshot
    if (!success) {
      isInitialized = false;
      await fetchOrderBookSnapshot();
      return;
    }
    
    // Calculate and publish mid price after update
    await calculateAndPublishMidPrice();
  } catch (error) {
    logger.error('Error processing order book update:', error);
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

// Setup WebSocket connection for order book updates
export function setupWebSocket(): void {
  const wsSymbol = symbol.toLowerCase();
  const wsUrl = `${config.binance.wsUrl}/${wsSymbol}@depth`;
  
  logger.info(`Connecting to WebSocket: ${wsUrl}`);
  
  ws = new WebSocket(wsUrl);
  
  ws.on('open', () => {
    logger.info('WebSocket connection established');
  });
  
  ws.on('message', (data: WebSocket.Data) => {
    try {
      const update = JSON.parse(data.toString()) as BinanceOrderBookUpdate;
      processOrderBookUpdate(update).catch(err => {
        logger.error('Error in processOrderBookUpdate:', err);
      });
    } catch (error) {
      logger.error('Error parsing WebSocket message:', error);
    }
  });
  
  ws.on('error', (error) => {
    logger.error('WebSocket error:', error);
  });
  
  ws.on('close', (code, reason) => {
    logger.warn(`WebSocket connection closed: ${code} - ${reason}`);
    
    // Reconnect after delay
    setTimeout(() => {
      counterIncrement('websocketReconnects', { symbol: config.trading.symbol });
      logger.info('Attempting to reconnect WebSocket...');
      setupWebSocket();
    }, config.binance.reconnectInterval);
  });
}

// Close WebSocket connection
export function closeWebSocket(): void {
  if (ws) {
    ws.close();
    ws = null;
    logger.info('WebSocket connection closed');
  }
}