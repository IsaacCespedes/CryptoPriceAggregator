import { Request, Response, NextFunction } from 'express';
import { getGlobalPriceIndex } from '../../services/redis';
import { calculateGlobalPriceIndex, getAllSymbols } from '../../services/price-calculator';
import { ApiError } from '../middleware/error';
import logger from '../../utils/logger';
import { counterIncrement } from '../../utils/metrics';

// Get global price index
export async function getPrice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const symbol = (req.query.symbol as string) || 'BTC/USDT';
    const includeDetails = req.query.details === 'true';
    
    // Track API request
    counterIncrement('apiRequests', {
      endpoint: '/api/v1/price',
      method: 'GET',
      status_code: '200'
    });
    
    // Try to get from Redis first
    let priceIndex = await getGlobalPriceIndex(symbol);
    
    // If not in Redis or forced recalculation requested, calculate it
    if (!priceIndex || req.query.recalculate === 'true') {
      priceIndex = await calculateGlobalPriceIndex(symbol);
      
      if (!priceIndex) {
        throw new ApiError(503, 'PRICE_UNAVAILABLE', 
          `Global price index for ${symbol} is currently unavailable`);
      }
    }
    
    // Remove details if not requested
    if (!includeDetails && priceIndex.details) {
      const { details, ...rest } = priceIndex;
      priceIndex = rest;
    }
    
    res.json({
      success: true,
      data: priceIndex
    });
  } catch (error) {
    if (error instanceof ApiError) {
      counterIncrement('apiRequests', {
        endpoint: '/api/v1/price',
        method: 'GET',
        status_code: error.status.toString()
      });
    } else {
      counterIncrement('apiRequests', {
        endpoint: '/api/v1/price',
        method: 'GET',
        status_code: '500'
      });
    }
    
    next(error);
  }
}

// Get all available symbols
export async function getSymbols(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Track API request
    counterIncrement('apiRequests', {
      endpoint: '/api/v1/symbols',
      method: 'GET',
      status_code: '200'
    });
    
    const symbols = getAllSymbols();
    
    res.json({
      success: true,
      data: {
        symbols
      }
    });
  } catch (error) {
    counterIncrement('apiRequests', {
      endpoint: '/api/v1/symbols',
      method: 'GET',
      status_code: '500'
    });
    
    next(error);
  }
}

// Health check endpoint
export function healthCheck(req: Request, res: Response): void {
  // Track API request
  counterIncrement('apiRequests', {
    endpoint: '/health',
    method: 'GET',
    status_code: '200'
  });
  
  res.json({
    status: 'ok',
    timestamp: Date.now()
  });
}