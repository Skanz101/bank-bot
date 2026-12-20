import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { SAMPLE_TRANSACTIONS } from '../src/bots/bbva/mock.js';

function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

describe('HTTP app', () => {
  let server;
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await listen(createApp({
      mode: 'live',
      bot: {
        async fetch() {
          return { error: null, data: SAMPLE_TRANSACTIONS };
        }
      }
    })));
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('serves the BBVA form', async () => {
    const response = await fetch(`${baseUrl}/bbva/`);
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.match(html, /Get transactions as JSON/);
  });

  it('redirects / to the form', async () => {
    const response = await fetch(`${baseUrl}/`, { redirect: 'manual' });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/bbva/');
  });

  it('reports health', async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, botMode: 'live' });
  });

  it('rejects missing credentials', async () => {
    const response = await fetch(`${baseUrl}/bbva/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      errors: [{ code: 'missing_credentials' }]
    });
  });

  it('returns transactions from the injected bot', async () => {
    const response = await fetch(`${baseUrl}/bbva/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'demo', password: 'demo' })
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), SAMPLE_TRANSACTIONS);
  });
});

describe('mock bot mode', () => {
  let server;
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await listen(createApp({ mode: 'mock' })));
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('reports mock health from the app mode', async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, botMode: 'mock' });
  });

  it('returns sample transactions without launching a browser', async () => {
    const response = await fetch(`${baseUrl}/bbva/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'username=local&password=local'
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), SAMPLE_TRANSACTIONS);
  });
});
