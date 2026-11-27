import {
  calendarOn,
  dueDate,
  shiftMonth,
  suggestFirstPaymentMonth,
  type CardCalendar,
} from '../billing/cardCalendar';

export interface SubscriptionVersion {
  card_id: string;
  amount_cents: number;
  effective_from: string;
}

interface MonthlySubscription {
  start_date: string;
  end_date: string | null;
  subscription_versions: readonly SubscriptionVersion[];
}

export function versionOn(
  versions: readonly SubscriptionVersion[],
  date: string,
) {
  return versions.reduce<SubscriptionVersion | undefined>(
    (latest, version) =>
      version.effective_from <= date &&
      (!latest || version.effective_from > latest.effective_from)
        ? version
        : latest,
    undefined,
  );
}

function paymentDateFor(chargeDate: string, history: readonly CardCalendar[]) {
  const calendar = calendarOn(history, chargeDate);
  if (!calendar) return undefined;
  try {
    const month = suggestFirstPaymentMonth(chargeDate, history);
    return month ? dueDate(month, calendar.dueDay) : undefined;
  } catch (error) {
    // A lead can place the due date outside the supported civil date range.
    if (!(error instanceof RangeError)) throw error;
    return undefined;
  }
}

export function monthlyCharges(
  subscription: MonthlySubscription,
  from: string,
  through: string,
  calendars: ReadonlyMap<string, readonly CardCalendar[]>,
) {
  const start = from > subscription.start_date ? from : subscription.start_date;
  const nominalDay = Number(subscription.start_date.slice(8));
  const result: {
    chargeDate: string;
    paymentDate: string | undefined;
    cardId: string;
    cents: number;
  }[] = [];
  if (start > through) return result;
  const lastMonth = through.slice(0, 7);
  let month = start.slice(0, 7);
  while (month <= lastMonth) {
    const chargeDate = dueDate(month, nominalDay);
    if (subscription.end_date && chargeDate >= subscription.end_date) break;
    if (chargeDate >= start && chargeDate <= through) {
      const version = versionOn(subscription.subscription_versions, chargeDate);
      if (!version)
        throw new Error('Subscription is missing its initial version.');
      const history = calendars.get(version.card_id) ?? [];
      result.push({
        chargeDate,
        paymentDate: paymentDateFor(chargeDate, history),
        cardId: version.card_id,
        cents: version.amount_cents,
      });
    }
    if (month === lastMonth) break;
    month = shiftMonth(month, 1);
  }
  return result;
}
