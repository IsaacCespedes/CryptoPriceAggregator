import pino from 'pino';
import config from '../config';

const logger = pino({
  level: config.logging.level,
  transport: {
    target: 'pino/file',
    options: {
      destination: 1, // stdout
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  },
});

export default logger;