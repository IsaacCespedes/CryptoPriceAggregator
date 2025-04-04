import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import routes from './routes';
import { errorMiddleware } from './middleware/error';
import config from '../config';
import logger from '../utils/logger';

export function createServer() {
  const app = express();
  
  // Middleware
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(pinoHttp({ logger }));
  
  // Routes
  app.use(routes);
  
  // Error handler
  app.use(errorMiddleware);
  
  return app;
}

export function startServer() {
  const app = createServer();
  
  const server = app.listen(config.server.port, () => {
    logger.info(`API server listening on port ${config.server.port}`);
  });
  
  return server;
}