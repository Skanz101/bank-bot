import { chromium } from 'playwright';

const DEFAULT_ORIGIN = 'https://www.bbva.es';
const LOGIN_PATH = '/particulares/index.jsp';
const TRANSACTIONS_PATH =
  '/BBVANet/subhome-cuentas-tarjetas/buscadormovimientos/0?numeroMovimientosPorPagina=20';

function transactionsUrl(origin) {
  return new URL(TRANSACTIONS_PATH, origin).toString();
}

async function fetchTransactions(page, origin) {
  // Original bot waited so the authenticated session could settle.
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const payload = await page.evaluate(async (url) => {
    const response = await fetch(url, { credentials: 'include' });
    if (!response.ok) {
      return {
        errors: [{
          code: 'request_error',
          meta: { url, statusText: response.statusText }
        }]
      };
    }

    const body = await response.json();
    return (body.listaMovimientos || []).map((transaction) => ({
      transactionDate: new Date(transaction.fechaMovimiento).toISOString(),
      valueDate: new Date(transaction.fechaValor).toISOString(),
      description: transaction.concepto,
      category: transaction.humanSubcategoryDescription,
      currency: transaction.importe.codigoDivisa,
      amount: transaction.importe.importe,
      balance: transaction.disponible.importe
    }));
  }, transactionsUrl(origin));

  if (payload?.errors) {
    return { error: payload.errors[0], data: null };
  }

  return { error: null, data: payload };
}

async function login(page, username, password, origin) {
  await page.goto(new URL(LOGIN_PATH, origin).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: 10000
  });
  await page.click('.c-menu-accesoUsuario .c-botones-generico');
  await page.fill('input[name="eai_user"]', username);
  await page.fill('input[name="eai_password"]', password);
  await page.click('#acceder');

  await page.waitForFunction(() => {
    const pattern = /Online banking by BBVA|Banca Online de BBVA/i;
    if (document.title.match(pattern)) {
      const validationOutput = document.getElementById('validationSummaryOutput');
      return Boolean(validationOutput && validationOutput.textContent.trim() !== '');
    }
    return ['Error', 'BBVA'].includes(document.title);
  }, null, { timeout: 10000 });

  const title = await page.title();
  if (title === 'BBVA') {
    return { error: null };
  }
  return { error: { code: 'login_error' } };
}

async function fetch({
  username,
  password,
  origin = process.env.BBVA_ORIGIN || DEFAULT_ORIGIN
} = {}) {
  let browser;

  try {
    browser = await chromium.launch({
      headless: process.env.BBVA_HEADLESS !== 'false'
    });
    const page = await browser.newPage();
    await page.route('**/*', (route) => {
      if (route.request().resourceType() === 'image') {
        return route.abort();
      }
      return route.continue();
    });

    const loginResult = await login(page, username, password, origin);
    if (loginResult.error) {
      return { error: loginResult.error, data: null };
    }

    return await fetchTransactions(page, origin);
  } catch (err) {
    return {
      error: { code: 'run_error', meta: { data: err.toString() } },
      data: null
    };
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

export default { fetch };
export { fetch, DEFAULT_ORIGIN };
