import {
  installmentDueDate,
  shiftMonth,
  type CardCalendar,
} from '../billing/cardCalendar';

import { MAX_COMMITMENT_CENTS } from '../money';

export const MAX_INSTALLMENTS = 120;
export const MIN_INSTALLMENTS = 2;

export function splitInstallments(total: number, count: number) {
  if (
    !Number.isInteger(count) ||
    count < MIN_INSTALLMENTS ||
    count > MAX_INSTALLMENTS
  ) {
    throw new RangeError('Quantidade de parcelas deve estar entre 2 e 120.');
  }
  if (
    !Number.isInteger(total) ||
    total < count ||
    total > MAX_COMMITMENT_CENTS
  ) {
    throw new RangeError(
      'Informe um total de até R$ 999.999,99 com pelo menos um centavo por parcela.',
    );
  }
  const base = Math.floor(total / count);
  return Array.from(
    { length: count },
    (_, index) => base + (index < total % count ? 1 : 0),
  );
}

export function firstMonthFromReference(
  month: string,
  installment: number,
  count: number,
) {
  if (
    !Number.isInteger(installment) ||
    installment < 1 ||
    installment > count
  ) {
    throw new RangeError(
      'A parcela de referência deve estar entre a primeira e a última.',
    );
  }
  return shiftMonth(month, 1 - installment);
}

export function purchaseSchedule(
  total: number,
  count: number,
  first: string,
  calendars: readonly CardCalendar[],
) {
  return splitInstallments(total, count).map((cents, index) => {
    const month = shiftMonth(first, index);
    return {
      number: index + 1,
      month,
      cents,
      due: installmentDueDate(month, calendars),
    };
  });
}

export function purchaseProgress(
  schedule: ReturnType<typeof purchaseSchedule>,
  month: string,
) {
  const reached = schedule.filter((item) => item.month <= month).length;
  const status: 'future' | 'ongoing' | 'completed' =
    reached === 0
      ? 'future'
      : schedule.at(-1)?.month === month || reached < schedule.length
        ? 'ongoing'
        : 'completed';
  return {
    status,
    reached,
    reference: schedule[Math.max(0, reached - 1)],
    remaining: schedule
      .slice(reached)
      .reduce((sum, item) => sum + item.cents, 0),
  };
}
