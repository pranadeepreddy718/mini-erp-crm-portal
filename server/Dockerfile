FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

RUN npm run build

EXPOSE 5000

CMD ["sh", "-c", "npx prisma db push && npm run db:seed && npm start"]
