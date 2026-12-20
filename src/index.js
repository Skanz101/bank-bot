import { createApp } from './app.js';

const port = Number(process.env.PORT) || 5000;
const app = createApp();

app.listen(port, () => {
  const mode = process.env.BBVA_BOT_MODE === 'mock' ? 'mock' : 'live';
  console.log(`BankBotsBank running on port ${port} (${mode} bot)`);
});
