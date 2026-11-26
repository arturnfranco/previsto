import { client } from '../../lib/supabase/client';
import type { Tables, TablesInsert } from '../../types/database';

export const purchaseKey = ['purchases'] as const;
export const purchaseCardKey = ['cards', 'purchase-options'] as const;
export type Purchase = Tables<'purchases'>;
export type PurchaseInput = Omit<TablesInsert<'purchases'>, 'id' | 'user_id'>;

function backend() {
  if (!client) throw new Error('Supabase client is unavailable.');
  return client;
}

export async function listPurchases() {
  const { data, error } = await backend().from('purchases').select('*');
  if (error) throw error;
  return data;
}

export async function listPurchaseCards() {
  const { data, error } = await backend()
    .from('cards')
    .select(
      'id, name, active, card_calendars(effective_from, due_day, closing_lead_days)',
    )
    .order('name');
  if (error) throw error;
  return data.map(({ card_calendars, ...card }) => ({
    ...card,
    calendars: card_calendars.map((row) => ({
      effectiveFrom: row.effective_from,
      dueDay: row.due_day,
      closingLeadDays: row.closing_lead_days,
    })),
  }));
}

export type PurchaseCard = Awaited<
  ReturnType<typeof listPurchaseCards>
>[number];

export async function savePurchase({
  id,
  input,
}: {
  id?: string;
  input: PurchaseInput;
}) {
  const table = backend().from('purchases');
  const query = id ? table.update(input).eq('id', id) : table.insert(input);
  const { error } = await query.select('id').single();
  if (error) throw error;
}

export async function deletePurchase(id: string) {
  const { error } = await backend()
    .from('purchases')
    .delete()
    .eq('id', id)
    .select('id')
    .single();
  if (error) throw error;
}
