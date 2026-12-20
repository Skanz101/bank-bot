import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBbvaRouter } from './routes/bbva.js';
import BbvaBot from './bots/bbva/index.js';
import { createMockBbvaBot } from './bots/bbva/mock.js';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

export function resolveBbvaBot({
  mode = process.env.BBVA_BOT_MODE,
  bot
} = {}) {
  if (bot) {
    return bot;
  }
  if (mode === 'mock') {
    return createMockBbvaBot();
  }
  return BbvaBot;
}

export function createApp({ bot } = {}) {
  const app = express();
  const bbvaBot = resolveBbvaBot({ bot });

  app.disable('x-powered-by');
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(express.static(publicDir));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, botMode: process.env.BBVA_BOT_MODE === 'mock' ? 'mock' : 'live' });
  });

  app.get('/', (_req, res) => {
    res.redirect('/bbva/');
  });

  app.use('/bbva', createBbvaRouter(bbvaBot));

  return app;
}
