import { describe, expect, it } from 'vitest';
import {
  closingDate,
  dueDate,
  installmentDueDate,
  suggestFirstPaymentMonth,
  todayInRecife,
} from './cardCalendar';

const initial = { effectiveFrom: '2026-07-01', dueDay: 10, closingLeadDays: 7 };

describe('card calendars', () => {
  it.each([
    ['2026-11-20', '2026-12'],
    ['2026-12-01', '2026-12'],
    ['2026-12-03', '2027-01'],
    ['2026-12-05', '2027-01'],
  ])('suggests the payment month for a purchase on %s', (charge, month) => {
    expect(suggestFirstPaymentMonth(charge, [initial])).toBe(month);
  });

  it('subtracts the lead from the adjusted due date and crosses month boundaries', () => {
    expect(closingDate(dueDate('2027-02', 31), 7)).toBe('2027-02-21');
    expect(closingDate(dueDate('2028-02', 31), 7)).toBe('2028-02-22');
    expect(closingDate(dueDate('2027-03', 5), 10)).toBe('2027-02-23');
    expect(dueDate('2027-03', 31)).toBe('2027-03-31');
  });

  it('keeps the original month and historic installment dates when a calendar changes', () => {
    const history = [
      initial,
      { ...initial, effectiveFrom: '2027-02-01', dueDay: 20 },
    ];
    expect(installmentDueDate('2027-01', history)).toBe('2027-01-10');
    expect(installmentDueDate('2027-02', history)).toBe('2027-02-20');
  });

  it('keeps the old day in the transition month when either due day is before the effective date', () => {
    const early = { ...initial, effectiveFrom: '2027-05-15', dueDay: 20 };
    expect(installmentDueDate('2027-05', [initial, early])).toBe('2027-05-10');
    const late = { ...early, effectiveFrom: '2026-07-01' };
    const newVersion = { ...initial, effectiveFrom: '2027-05-15', dueDay: 10 };
    expect(installmentDueDate('2027-05', [newVersion, late])).toBe(
      '2027-05-20',
    );
    expect(installmentDueDate('2027-06', [late, newVersion])).toBe(
      '2027-06-10',
    );
  });

  it('uses the version known on the charge date and leaves unknown history unresolved', () => {
    const next = { ...initial, effectiveFrom: '2026-12-03', dueDay: 20 };
    expect(suggestFirstPaymentMonth('2026-12-03', [next, initial])).toBe(
      '2026-12',
    );
    expect(suggestFirstPaymentMonth('2026-06-30', [initial])).toBeUndefined();
    expect(installmentDueDate('2026-06', [initial])).toBeUndefined();
  });

  it('uses the Recife date at UTC midnight', () => {
    expect(todayInRecife(new Date('2027-01-01T01:59:00Z'))).toBe('2026-12-31');
  });
});
