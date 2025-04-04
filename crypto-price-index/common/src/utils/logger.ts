import pino from 'pino';

// Create a configurable logger factory
export function createLogger(options: {
  name?: string;
  level?: string;
  prettyPrint?: boolean;
}) {
  const { name = 'app', level = 'info', prettyPrint = true } = options;
  
  return pino({
    name,
    level,
    transport: prettyPrint ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
      },
    } : undefined,
  });
}

// Export a default logger for quick use
export default createLogger({ name: 'common' });