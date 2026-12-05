FROM node:22-slim
WORKDIR /app

# Install dependencies first so this layer is cached until package.json changes.
COPY package*.json ./
RUN npm ci

COPY . .
CMD ["npm", "run", "dev"]
