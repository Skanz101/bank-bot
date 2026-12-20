# BankBotsBank

BankBotsBank is a small Express app that exposes BBVA account transactions as JSON. The original project used Nightmare and Node 6; this version runs on current Node with Playwright.

## Local setup

Requires Node 20 or newer.

```bash
npm install
npx playwright install chromium
```

Start the server in mock mode to try the form without contacting a bank or using real credentials:

```bash
BBVA_BOT_MODE=mock npm start
```

Then open [http://127.0.0.1:5000/bbva/](http://127.0.0.1:5000/bbva/). Any non-empty username and password returns sample transactions.

Live mode is the default (`npm start`). It still uses the 2016 BBVA page flow and will fail if that site no longer matches those selectors. Do not send real bank credentials to an untrusted host.

## API

`POST /bbva/transactions`

- Form or JSON body with `username` and `password`
- `400` with `missing_credentials` when either field is empty
- `200` with a transaction array on success
- `500` with a bot error code on failure

`GET /health` returns `{ "ok": true }`.

## Tests

```bash
npm test
```

The suite covers the HTTP API, mock mode, and the Playwright bot against a local fixture. It does not log into BBVA.

## Docker

```bash
docker build -t bank-bot .
docker run --rm -p 5000:5000 -e BBVA_BOT_MODE=mock bank-bot
```

## License

MIT
