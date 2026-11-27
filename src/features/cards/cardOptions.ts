import { client } from '../../lib/supabase/client';

export const cardOptionsKey = ['cards', 'options'] as const;

export async function listCardOptions() {
  if (!client) throw new Error('Supabase client is unavailable.');
  const { data, error } = await client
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

export type CardOption = Awaited<ReturnType<typeof listCardOptions>>[number];
