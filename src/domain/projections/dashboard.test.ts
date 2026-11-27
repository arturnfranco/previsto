import { expect, it } from 'vitest';
import { difference, projectDashboard } from './dashboard';

const initial = { dueDay: 10, closingLeadDays: 7, effectiveFrom: '2020-01-01' };
const calendars = new Map([
  ['old', [initial]],
  ['new', [{ ...initial, dueDay: 15 }]],
]);
const month = '2026-11';
const common = { month, calendars, purchases: [], subscriptions: [] };
const purchase = {
  id: 'p1',
  description: 'Compra',
  category_id: 'shop',
  card_id: 'old',
  total_amount_cents: 36000,
  installment_count: 2,
  first_invoice_month: '2026-10-01',
};

it('covers 12 months and counts future balance beyond the chart', () => {
  const data = projectDashboard({
    ...common,
    purchases: [
      purchase,
      { ...purchase, id: 'p2', total_amount_cents: 24000 },
      {
        ...purchase,
        id: 'p3',
        first_invoice_month: '2027-11-01',
        total_amount_cents: 4000,
      },
    ],
  });
  expect(data.projection).toHaveLength(12);
  expect(data.projection.map((row) => row.month).at(-1)).toBe('2027-10');
  expect(data.selected).toEqual({
    month,
    purchase: 30000,
    subscription: 0,
    total: 30000,
  });
  expect(data.futurePurchase).toBe(4000);
  expect(data.reduction).toBe(30000);
  expect(data.ending.map((item) => item.name)).toEqual(['Compra', 'Compra']);
  expect([...data.byCard]).toEqual([['old', 30000]]);
  expect([...data.byCategory]).toEqual([['shop', 30000]]);
});

it('includes earlier charges in the correct invoice and filters by the historical card', () => {
  const subscription = {
    id: 's',
    name: 'Assinatura',
    category_id: 'services',
    start_date: '2026-08-28',
    end_date: '2026-11-01',
    subscription_versions: [
      { card_id: 'old', amount_cents: 10000, effective_from: '2026-08-28' },
      { card_id: 'new', amount_cents: 12000, effective_from: '2026-10-01' },
    ],
  };
  const all = projectDashboard({ ...common, subscriptions: [subscription] });
  expect(all.previous.total).toBe(10000);
  expect(all.selected.total).toBe(12000);
  expect(all.current[0]).toMatchObject({
    kind: 'subscription',
    chargeDate: '2026-10-28',
    due: '2026-11-15',
    cardId: 'new',
  });
  const filtered = projectDashboard({
    ...common,
    cardId: 'old',
    categoryId: 'services',
    subscriptions: [subscription],
    purchases: [purchase],
  });
  expect(filtered.previous.total).toBe(10000);
  expect(filtered.selected.total).toBe(0);
  expect(filtered.current).toEqual([]);
  const newCard = projectDashboard({
    ...common,
    cardId: 'new',
    categoryId: 'services',
    subscriptions: [subscription],
  });
  expect(newCard.previous.total).toBe(0);
  expect(newCard.selected.total).toBe(12000);
});

it('uses confirmed purchase months even when a due day is unknown and flags unresolved subscriptions', () => {
  const subscription = {
    id: 's',
    name: 'Assinatura',
    category_id: 'services',
    start_date: '2026-11-01',
    end_date: '2026-11-02',
    subscription_versions: [
      { card_id: 'old', amount_cents: 10000, effective_from: '2026-11-01' },
    ],
  };
  const data = projectDashboard({
    ...common,
    calendars: new Map(),
    subscriptions: [subscription],
    purchases: [purchase],
  });
  expect(data.current[0]).toMatchObject({
    kind: 'purchase',
    month,
    due: undefined,
    cents: 18000,
  });
  expect(data.unknownSubscriptionDates).toBe(1);
  expect(data.selected.subscription).toBe(0);
});

it('calculates monetary and percentage changes and handles a zero base', () => {
  expect(difference(12000, 10000)).toEqual({ cents: 2000, percentage: 0.2 });
  expect(difference(12000, 0)).toEqual({ cents: 12000, percentage: null });
  expect(difference(0, 0)).toEqual({ cents: 0, percentage: 0 });
});
