import { Request, Response, NextFunction } from 'express';
import logger from '../../utils/logger';
import { ErrorResponse } from '../../models/types';

export class ApiError extends Error {
  status: number;
  code: string;
  
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'ApiError';
  }
}

export function errorMiddleware(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  let errorResponse: ErrorResponse;
  
  if (err instanceof ApiError) {
    errorResponse = {
      status: err.status,
      code: err.code,
      message: err.message
    };
  } else {
    // Default to 500 Internal Server Error for unexpected errors
    errorResponse = {
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    };
    
    // Log the full error details for internal errors
    logger.error('Unexpected error:', err);
  }
  
  res.status(errorResponse.status).json({
    success: false,
    error: errorResponse
  });
}