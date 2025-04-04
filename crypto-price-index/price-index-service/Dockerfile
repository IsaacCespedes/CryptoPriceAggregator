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

# Expose API and metrics ports
EXPOSE 3000
EXPOSE 8080

# Start the service
CMD ["node", "dist/index.js"]