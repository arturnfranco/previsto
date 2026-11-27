export interface CardCalendar {
  effectiveFrom: string;
  dueDay: number;
  closingLeadDays: number;
}

function civilDate(value: string) {
  const date = new Date(value + 'T00:00:00Z');
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new RangeError('Invalid civil date.');
  }
  return date;
}

function iso(date: Date) {
  if (
    !Number.isFinite(date.getTime()) ||
    date.getUTCFullYear() > 9999 ||
    date.getUTCFullYear() < 1
  ) {
    throw new RangeError('Date outside supported range.');
  }
  return date.toISOString().slice(0, 10);
}

function shiftDays(value: string, days: number) {
  const date = civilDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return iso(date);
}

export function earliestChargeForDueWindow(firstDue: string, maxLead: number) {
  // The preceding nominal due date can be up to 31 days before the window.
  const firstSupported = civilDate('0001-01-01');
  const availableDays =
    (civilDate(firstDue).getTime() - firstSupported.getTime()) / 86_400_000;
  return shiftDays(firstDue, -Math.min(availableDays, maxLead + 31));
}

export function dueDate(month: string, day: number) {
  if (!Number.isInteger(day) || day < 1 || day > 31)
    throw new RangeError('Invalid due day.');
  const date = civilDate(month + '-01');
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return iso(date);
}

export function closingDate(due: string, leadDays: number) {
  if (!Number.isSafeInteger(leadDays) || leadDays < 1)
    throw new RangeError('Invalid closing lead.');
  return shiftDays(due, -leadDays);
}

export function calendarOn(history: readonly CardCalendar[], date: string) {
  return history.reduce<CardCalendar | undefined>(
    (latest, calendar) =>
      calendar.effectiveFrom <= date &&
      (!latest || calendar.effectiveFrom > latest.effectiveFrom)
        ? calendar
        : latest,
    undefined,
  );
}

export function suggestFirstPaymentMonth(
  charge: string,
  history: readonly CardCalendar[],
) {
  const calendar = calendarOn(history, charge);
  if (!calendar) return undefined;
  const { dueDay, closingLeadDays } = calendar;
  if (!Number.isSafeInteger(closingLeadDays) || closingLeadDays < 1)
    throw new RangeError('Invalid closing lead.');
  // A closing date after the charge is equivalent to a due date after charge plus the lead.
  const boundary = shiftDays(charge, closingLeadDays);
  const month = boundary.slice(0, 7);
  if (dueDate(month, dueDay) > boundary) return month;
  const next = civilDate(month + '-01');
  next.setUTCMonth(next.getUTCMonth() + 1);
  return iso(next).slice(0, 7);
}

export function installmentDueDate(
  month: string,
  history: readonly CardCalendar[],
) {
  const monthEnd = dueDate(month, 31);
  let previous: string | undefined;
  for (const calendar of [...history].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom),
  )) {
    if (calendar.effectiveFrom > monthEnd) break;
    const next = dueDate(month, calendar.dueDay);
    if (
      next < calendar.effectiveFrom ||
      (previous && previous < calendar.effectiveFrom)
    )
      continue;
    previous = next;
  }
  return previous;
}

export function todayInRecife(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Recife',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((value) => value.type === type)?.value;
  return part('year') + '-' + part('month') + '-' + part('day');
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
