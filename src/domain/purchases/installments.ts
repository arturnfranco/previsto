import { installmentDueDate, type CardCalendar } from '../billing/cardCalendar';

export const MAX_PURCHASE_CENTS = 99_999_999;
export const MAX_INSTALLMENTS = 120;
export const MIN_INSTALLMENTS = 2;

export function parseCents(text: string) {
  const input = text.trim();
  const grouped = /^(\d{1,3}\.\d{3})(?:,(\d{1,2}))?$/.exec(input);
  if (grouped)
    return (
      Number(grouped[1]?.replace('.', '')) * 100 +
      Number((grouped[2] ?? '').padEnd(2, '0'))
    );
  const match = /^(\d{1,6})(?:[,.](\d{1,2}))?$/.exec(input);
  if (!match) return undefined;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

export function splitInstallments(total: number, count: number) {
  if (
    !Number.isInteger(count) ||
    count < MIN_INSTALLMENTS ||
    count > MAX_INSTALLMENTS
  ) {
    throw new RangeError('Quantidade de parcelas deve estar entre 2 e 120.');
  }
  if (!Number.isInteger(total) || total < count || total > MAX_PURCHASE_CENTS) {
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

export function shiftMonth(value: string, offset: number) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))
    throw new RangeError('Informe um mês e ano válidos.');
  const date = new Date(value + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + offset);
  if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999)
    throw new RangeError('Mês fora do intervalo aceito.');
  return date.toISOString().slice(0, 7);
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
