import { Router } from 'express';
import * as priceController from './controllers/price';

const router = Router();

// API routes
router.get('/api/v1/price', priceController.getPrice);
router.get('/api/v1/symbols', priceController.getSymbols);

// Health check
router.get('/health', priceController.healthCheck);

export default router;