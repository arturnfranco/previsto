import { client } from '../../lib/supabase/client';
import { readPages } from '../../lib/supabase/readPages';
import type { Database } from '../../types/database';

export const subscriptionsKey = ['subscriptions'] as const;

function backend() {
  if (!client) throw new Error('Supabase client is unavailable.');
  return client;
}

export async function listSubscriptions() {
  return readPages((after, limit) => {
    const query = backend()
      .from('subscriptions')
      .select(
        'id, name, category_id, start_date, end_date, notes, subscription_versions(card_id, amount_cents, effective_from)',
      )
      .order('id')
      .limit(limit);
    return after ? query.gt('id', after) : query;
  });
}

export type Subscription = Awaited<
  ReturnType<typeof listSubscriptions>
>[number];
type Functions = Database['public']['Functions'];
export type SubscriptionChange =
  | { kind: 'create'; args: Functions['create_subscription']['Args'] }
  | {
      kind: 'schedule';
      args: Functions['schedule_subscription_version']['Args'];
    }
  | { kind: 'cancel'; args: Functions['cancel_subscription']['Args'] }
  | { kind: 'delete'; id: string };

export async function changeSubscription(change: SubscriptionChange) {
  const db = backend();
  const { error } =
    change.kind === 'create'
      ? await db.rpc('create_subscription', change.args)
      : change.kind === 'schedule'
        ? await db.rpc('schedule_subscription_version', change.args)
        : change.kind === 'cancel'
          ? await db.rpc('cancel_subscription', change.args)
          : await db
              .from('subscriptions')
              .delete()
              .eq('id', change.id)
              .select('id')
              .single();
  if (error) throw error;
}
