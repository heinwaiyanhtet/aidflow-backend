FROM node:latest

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npx prisma generate

EXPOSE 3000

CMD ["npx", "ts-node", "index.ts"]


# docker build -t fastify-api .

# docker run -p 3000:3000 fastify-api