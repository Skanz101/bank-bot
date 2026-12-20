const SAMPLE_TRANSACTIONS = [
  {
    transactionDate: '2026-01-15T00:00:00.000Z',
    valueDate: '2026-01-15T00:00:00.000Z',
    description: 'Sample local grocery purchase',
    category: 'Groceries',
    currency: 'EUR',
    amount: -24.5,
    balance: 975.5
  },
  {
    transactionDate: '2026-01-14T00:00:00.000Z',
    valueDate: '2026-01-14T00:00:00.000Z',
    description: 'Sample local salary deposit',
    category: 'Income',
    currency: 'EUR',
    amount: 1000,
    balance: 1000
  }
];

export function createMockBbvaBot() {
  return {
    async fetch() {
      return { error: null, data: SAMPLE_TRANSACTIONS };
    }
  };
}

export { SAMPLE_TRANSACTIONS };
