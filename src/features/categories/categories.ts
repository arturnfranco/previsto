import { client } from '../../lib/supabase/client';

export const categoryKey = ['categories'] as const;

export async function listCategories() {
  if (!client) throw new Error('Supabase client is unavailable.');
  const { data, error } = await client
    .from('categories')
    .select('id, name, active')
    .order('name');
  if (error) throw error;
  return data;
}

export async function createCategory(name: string) {
  if (!client) throw new Error('Supabase client is unavailable.');
  const { data, error } = await client
    .from('categories')
    .insert({ name })
    .select('id, name, active')
    .single();
  if (error) throw error;
  return data;
}
