import { expect, it } from 'vitest';
import { monthlyCharges } from './monthly';
const initial = {
  card_id: 'old',
  amount_cents: 6000,
  effective_from: '2026-01-31',
};
const calendar = {
  dueDay: 10,
  closingLeadDays: 7,
  effectiveFrom: '2026-01-01',
};
const cards = new Map([
  ['old', [calendar]],
  ['new', [{ ...calendar, dueDay: 20 }]],
]);
const subscription = {
  start_date: '2026-01-31',
  end_date: null,
  subscription_versions: [initial],
};

it.each([
  ['2027', '28'],
  ['2028', '29'],
])('clamps February in %s and restores the nominal day', (year, lastDay) => {
  const charges = monthlyCharges(
    subscription,
    year + '-02-01',
    year + '-03-31',
    cards,
  );
  expect(charges.map(({ chargeDate }) => chargeDate)).toEqual([
    year + '-02-' + lastDay,
    year + '-03-31',
  ]);
  expect(charges.map(({ cents }) => cents)).toEqual([6000, 6000]);
});

it('keeps historic card and value, picks the new version on its effective date, and excludes cancellation day', () => {
  const changed = {
    ...subscription,
    end_date: '2027-04-30',
    subscription_versions: [
      { card_id: 'new', amount_cents: 7000, effective_from: '2027-03-31' },
      initial,
    ],
  };
  expect(monthlyCharges(changed, '2027-02-01', '2027-05-31', cards)).toEqual([
    {
      chargeDate: '2027-02-28',
      paymentDate: '2027-03-10',
      cardId: 'old',
      cents: 6000,
    },
    {
      chargeDate: '2027-03-31',
      paymentDate: '2027-04-20',
      cardId: 'new',
      cents: 7000,
    },
  ]);
});

it('preserves a charge due after cancellation and leaves an unknown calendar explicit', () => {
  const changed = { ...subscription, end_date: '2027-03-01' };
  expect(
    monthlyCharges(changed, '2027-02-01', '2027-03-31', cards)[0]?.paymentDate,
  ).toBe('2027-03-10');
  expect(
    monthlyCharges(changed, '2027-02-01', '2027-03-31', new Map())[0]
      ?.paymentDate,
  ).toBeUndefined();
  expect(monthlyCharges(changed, '2025-01-01', '2025-02-01', cards)).toEqual(
    [],
  );
});
