FROM node:22-bookworm

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx playwright install --with-deps chromium

ENV NODE_ENV=production
EXPOSE 5000

CMD ["npm", "run", "start"]
