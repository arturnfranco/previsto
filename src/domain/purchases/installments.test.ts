import { expect, it } from 'vitest';
import {
  firstMonthFromReference,
  purchaseProgress,
  purchaseSchedule,
  splitInstallments,
} from './installments';

import { parseCents } from '../money';

it('interprets cents exactly and allocates remainder to the earliest installments', () => {
  expect(parseCents('100,00')).toBe(10000);
  expect(parseCents('1.200,00')).toBe(120000);
  expect(parseCents('0.01')).toBe(1);
  expect(parseCents('0,001')).toBeUndefined();
  expect(splitInstallments(10000, 3)).toEqual([3334, 3333, 3333]);
  expect(splitInstallments(20000 * 6, 6)).toEqual(Array(6).fill(20000));
});

it('rejects zero installments, invalid quantity, excessive total and out-of-range references', () => {
  expect(() => splitInstallments(2, 3)).toThrow();
  expect(() => splitInstallments(100, 1)).toThrow();
  expect(() => splitInstallments(100000000, 2)).toThrow();
  expect(() => firstMonthFromReference('2026-11', 11, 10)).toThrow();
});

it('infers a historical schedule and calculates status, reference and remaining balance from the current month', () => {
  const schedule = purchaseSchedule(
    100000,
    10,
    firstMonthFromReference('2026-11', 6, 10),
    [],
  );
  expect(schedule[0]).toMatchObject({ month: '2026-06', due: undefined });
  expect(schedule.at(-1)?.month).toBe('2027-03');
  expect(purchaseProgress(schedule, '2026-05')).toMatchObject({
    status: 'future',
    reached: 0,
    remaining: 100000,
  });
  expect(purchaseProgress(schedule, '2026-11')).toMatchObject({
    status: 'ongoing',
    reached: 6,
    remaining: 40000,
    reference: { number: 6 },
  });
  expect(purchaseProgress(schedule, '2027-03').status).toBe('ongoing');
  expect(purchaseProgress(schedule, '2027-04')).toMatchObject({
    status: 'completed',
    remaining: 0,
  });
});

it('recalculates the entire schedule with new purchase data and preserves confirmed months across calendar changes', () => {
  const initial = {
    dueDay: 10,
    closingLeadDays: 7,
    effectiveFrom: '2026-01-01',
  };
  const changed = { ...initial, dueDay: 20, effectiveFrom: '2027-02-01' };
  const schedule = purchaseSchedule(10000, 3, '2027-01', [initial, changed]);
  expect(schedule.map(({ due }) => due)).toEqual([
    '2027-01-10',
    '2027-02-20',
    '2027-03-20',
  ]);
  const edited = purchaseSchedule(6000, 2, '2027-01', [initial, changed]);
  expect(edited.map(({ cents }) => cents)).toEqual([3000, 3000]);
});
