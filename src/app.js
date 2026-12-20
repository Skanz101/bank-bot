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

export function createApp({ bot, mode = process.env.BBVA_BOT_MODE } = {}) {
  const app = express();
  const botMode = mode === 'mock' ? 'mock' : 'live';
  const bbvaBot = resolveBbvaBot({ bot, mode });

  app.disable('x-powered-by');
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(express.static(publicDir));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, botMode });
  });

  app.get('/', (_req, res) => {
    res.redirect('/bbva/');
  });

  app.use('/bbva', createBbvaRouter(bbvaBot));

  return app;
}
