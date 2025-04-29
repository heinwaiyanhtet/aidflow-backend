FROM node:latest
 
WORKDIR /app
 
COPY package.json package.json
COPY package-lock.json package-lock.json
 
RUN npm install
 
COPY . .

CMD [ "ts-node", "index.ts" ]