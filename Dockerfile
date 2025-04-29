# Use official Node.js LTS image
FROM node:latest

# Set the working directory
WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the project files
COPY . .

# Generate Prisma client
RUN npx prisma generate

EXPOSE 3000

# Start the app using ts-node
CMD ["npx", "ts-node", "index.ts"]
