import {
  dueDate,
  earliestChargeForDueWindow,
  shiftMonth,
  type CardCalendar,
} from '../billing/cardCalendar';
import { purchaseSchedule } from '../purchases/installments';
import {
  monthlyCharges,
  type SubscriptionVersion,
} from '../subscriptions/monthly';

interface Commitment {
  id: string;
  category_id: string;
}
interface Purchase extends Commitment {
  card_id: string;
  description: string;
  total_amount_cents: number;
  installment_count: number;
  first_invoice_month: string;
}
interface Subscription extends Commitment {
  name: string;
  start_date: string;
  end_date: string | null;
  subscription_versions: readonly SubscriptionVersion[];
}

interface OccurrenceBase {
  id: string;
  name: string;
  categoryId: string;
  cardId: string;
  cents: number;
  due: string | undefined;
  month: string;
}
export type Occurrence = OccurrenceBase &
  (
    | { kind: 'purchase'; number: number; count: number }
    | { kind: 'subscription'; chargeDate: string }
  );
export interface MonthTotals {
  month: string;
  purchase: number;
  subscription: number;
  total: number;
}
export const firstDashboardMonth = '0001-02';
export const lastDashboardMonth = '9999-01';

export function difference(current: number, previous: number) {
  return {
    cents: current - previous,
    percentage: previous
      ? (current - previous) / previous
      : current === 0
        ? 0
        : null,
  };
}

export function projectDashboard({
  month,
  purchases,
  subscriptions,
  calendars,
  cardId,
  categoryId,
}: {
  month: string;
  purchases: readonly Purchase[];
  subscriptions: readonly Subscription[];
  calendars: ReadonlyMap<string, readonly CardCalendar[]>;
  cardId?: string;
  categoryId?: string;
}) {
  const previousMonth = shiftMonth(month, -1);
  const months = Array.from({ length: 12 }, (_, index) =>
    shiftMonth(month, index),
  );
  const through = dueDate(months.at(-1) ?? month, 31);
  const blank = (value: string): MonthTotals => ({
    month: value,
    purchase: 0,
    subscription: 0,
    total: 0,
  });
  const previous = blank(previousMonth);
  const selected = blank(month);
  const projection = [selected, ...months.slice(1).map(blank)];
  const buckets = new Map(
    [previous, ...projection].map((item) => [item.month, item]),
  );
  const current: Occurrence[] = [];
  const byCard = new Map<string, number>();
  const byCategory = new Map<string, number>();
  let futurePurchase = 0;
  let unknownSubscriptionDates = 0;
  function add(item: Occurrence) {
    const bucket = buckets.get(item.month);
    if (bucket) {
      bucket[item.kind] += item.cents;
      bucket.total += item.cents;
    }
    if (item.kind === 'purchase' && item.month > month)
      futurePurchase += item.cents;
    if (item.month === month) {
      current.push(item);
      byCard.set(item.cardId, (byCard.get(item.cardId) ?? 0) + item.cents);
      byCategory.set(
        item.categoryId,
        (byCategory.get(item.categoryId) ?? 0) + item.cents,
      );
    }
  }
  for (const item of purchases) {
    if (
      (cardId && item.card_id !== cardId) ||
      (categoryId && item.category_id !== categoryId)
    )
      continue;
    for (const part of purchaseSchedule(
      item.total_amount_cents,
      item.installment_count,
      item.first_invoice_month.slice(0, 7),
      calendars.get(item.card_id) ?? [],
    )) {
      add({
        ...part,
        id: item.id,
        name: item.description,
        kind: 'purchase',
        count: item.installment_count,
        categoryId: item.category_id,
        cardId: item.card_id,
      });
    }
  }
  for (const item of subscriptions) {
    if (categoryId && item.category_id !== categoryId) continue;
    const versions = item.subscription_versions;
    const matching = versions.filter(
      (version) => !cardId || version.card_id === cardId,
    );
    if (!matching.length) continue;
    let maxLead = 0;
    for (const version of matching) {
      for (const calendar of calendars.get(version.card_id) ?? [])
        maxLead = Math.max(maxLead, calendar.closingLeadDays);
    }
    const from = earliestChargeForDueWindow(previousMonth + '-01', maxLead);
    for (const charge of monthlyCharges(item, from, through, calendars)) {
      if (cardId && charge.cardId !== cardId) continue;
      if (!charge.paymentDate) {
        unknownSubscriptionDates++;
        continue;
      }
      add({
        id: item.id,
        name: item.name,
        kind: 'subscription',
        chargeDate: charge.chargeDate,
        due: charge.paymentDate,
        month: charge.paymentDate.slice(0, 7),
        categoryId: item.category_id,
        cardId: charge.cardId,
        cents: charge.cents,
      });
    }
  }
  const ending = current.filter(
    (item) => item.kind === 'purchase' && item.number === item.count,
  );
  current.sort(
    (a, b) =>
      (a.due ?? '').localeCompare(b.due ?? '') ||
      a.name.localeCompare(b.name, 'pt-BR'),
  );
  return {
    previous,
    selected,
    projection,
    current,
    byCard,
    byCategory,
    futurePurchase,
    ending,
    reduction: ending.reduce((total, item) => total + item.cents, 0),
    unknownSubscriptionDates,
  };
}
