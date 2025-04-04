FROM node:18-alpine

WORKDIR /app

# Copy package.json and install dependencies
COPY package*.json ./
RUN npm ci

# Copy application source
COPY tsconfig.json ./
COPY src/ ./src/

# Build the application
RUN npm run build

# Expose metrics port
EXPOSE 8080

# Start the service
CMD ["node", "dist/index.js"]