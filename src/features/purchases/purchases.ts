import { client } from '../../lib/supabase/client';
import { readPages } from '../../lib/supabase/readPages';
import type { Tables, TablesInsert } from '../../types/database';

export const purchaseKey = ['purchases'] as const;
export type Purchase = Tables<'purchases'>;
export type PurchaseInput = Omit<TablesInsert<'purchases'>, 'id' | 'user_id'>;

function backend() {
  if (!client) throw new Error('Supabase client is unavailable.');
  return client;
}

export async function listPurchases() {
  return readPages((after, limit) => {
    const query = backend()
      .from('purchases')
      .select('*')
      .order('id')
      .limit(limit);
    return after ? query.gt('id', after) : query;
  });
}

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
