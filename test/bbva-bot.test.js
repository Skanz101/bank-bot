import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import BbvaBot from '../src/bots/bbva/index.js';

const LOGIN_PAGE = `<!DOCTYPE html>
<html>
<head><title>Online banking by BBVA</title></head>
<body>
  <div class="c-menu-accesoUsuario">
    <button class="c-botones-generico" type="button">Access</button>
  </div>
  <form>
    <input name="eai_user" />
    <input name="eai_password" type="password" />
    <button id="acceder" type="button">Log in</button>
  </form>
  <div id="validationSummaryOutput"></div>
  <script>
    document.getElementById('acceder').addEventListener('click', () => {
      const user = document.querySelector('input[name="eai_user"]').value;
      const password = document.querySelector('input[name="eai_password"]').value;
      if (password === 'good-pass' && ['good-user', 'no-movements', 'slow-movements'].includes(user)) {
        document.cookie = 'fixture=' + user + '; path=/';
        document.title = 'BBVA';
        return;
      }
      document.getElementById('validationSummaryOutput').textContent = 'Invalid credentials';
    });
  </script>
</body>
</html>`;

function startFixtureServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');

    if (url.pathname === '/particulares/index.jsp') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(LOGIN_PAGE);
      return;
    }

    if (url.pathname.startsWith('/BBVANet/subhome-cuentas-tarjetas/buscadormovimientos/')) {
      const cookie = req.headers.cookie || '';
      if (cookie.includes('fixture=slow-movements')) {
        setTimeout(() => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ listaMovimientos: [] }));
        }, 6000);
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      if (cookie.includes('fixture=no-movements')) {
        res.end(JSON.stringify({ unexpected: true }));
        return;
      }

      res.end(JSON.stringify({
        listaMovimientos: [
          {
            fechaMovimiento: '2026-01-15T00:00:00.000Z',
            fechaValor: '2026-01-16T00:00:00.000Z',
            concepto: 'Fixture payment',
            humanSubcategoryDescription: 'Shopping',
            importe: { codigoDivisa: 'EUR', importe: -10.25 },
            disponible: { importe: 90.75 }
          }
        ]
      }));
      return;
    }

    res.writeHead(404);
    res.end('not found');
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

describe('BBVA Playwright bot', () => {
  let server;
  let origin;

  before(async () => {
    ({ server, origin } = await startFixtureServer());
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('returns mapped transactions after a successful fixture login', async () => {
    const result = await BbvaBot.fetch({
      username: 'good-user',
      password: 'good-pass',
      origin
    });

    assert.equal(result.error, null);
    assert.deepEqual(result.data, [
      {
        transactionDate: '2026-01-15T00:00:00.000Z',
        valueDate: '2026-01-16T00:00:00.000Z',
        description: 'Fixture payment',
        category: 'Shopping',
        currency: 'EUR',
        amount: -10.25,
        balance: 90.75
      }
    ]);
  });

  it('returns login_error for invalid fixture credentials', async () => {
    const result = await BbvaBot.fetch({
      username: 'bad-user',
      password: 'bad-pass',
      origin
    });

    assert.deepEqual(result.error, { code: 'login_error' });
    assert.equal(result.data, null);
  });

  it('returns request_error when the payload has no movements list', async () => {
    const result = await BbvaBot.fetch({
      username: 'no-movements',
      password: 'good-pass',
      origin
    });

    assert.equal(result.error.code, 'request_error');
    assert.equal(result.error.meta.statusText, 'missing_listaMovimientos');
    assert.equal(result.data, null);
  });

  it('returns request_timeout when the movements request stalls', async () => {
    const result = await BbvaBot.fetch({
      username: 'slow-movements',
      password: 'good-pass',
      origin
    });

    assert.equal(result.error.code, 'request_timeout');
    assert.equal(result.data, null);
  });
});
