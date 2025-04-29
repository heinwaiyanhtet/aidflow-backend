# Use official Node.js LTS image
FROM node:latest

# Set the working directory
WORKDIR /app

# Copy only package files first to leverage Docker layer caching
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the project files
COPY . .

# Ensure tsconfig is included if using TypeScript
COPY tsconfig.json .

# Start the app using ts-node (ensure ts-node and typescript are in deps or devDeps)
CMD ["npx", "ts-node", "index.ts"]
