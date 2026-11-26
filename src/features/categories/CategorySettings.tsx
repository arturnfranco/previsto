import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { client } from '../../lib/supabase/client';

const categoryKey = ['categories'] as const;

async function listCategories() {
  if (!client) throw new Error('Supabase client is unavailable.');
  const { data, error } = await client
    .from('categories')
    .select('id, name, active')
    .order('name');
  if (error) throw error;
  return data;
}

type Category = Awaited<ReturnType<typeof listCategories>>[number];
type Change =
  | { kind: 'save'; id?: string; name: string }
  | { kind: 'deactivate' | 'delete'; id: string };

async function changeCategory(change: Change) {
  if (!client) throw new Error('Supabase client is unavailable.');
  const id = change.id;
  if (change.kind === 'save' && id === undefined) {
    const { error } = await client
      .from('categories')
      .insert({ name: change.name });
    if (error) throw error;
    return;
  }
  if (id === undefined) throw new Error('Category ID is required.');
  const table = client.from('categories');
  const query =
    change.kind === 'delete'
      ? table.delete()
      : table.update(
          change.kind === 'save' ? { name: change.name } : { active: false },
        );
  const { error } = await query.eq('id', id).select('id').single();
  if (error) throw error;
}

export function CategorySettings() {
  const cache = useQueryClient();
  const categories = useQuery({
    queryKey: categoryKey,
    queryFn: listCategories,
  });
  const [editing, setEditing] = useState<Category>();
  const [name, setName] = useState('');
  const [confirming, setConfirming] = useState<Category>();
  const [message, setMessage] = useState('');
  const mutation = useMutation({
    mutationFn: changeCategory,
    async onSuccess(_result, change) {
      await cache.invalidateQueries({ queryKey: categoryKey });
      if (change.kind === 'save') {
        setName('');
        setEditing(undefined);
      }
      setConfirming(undefined);
      setMessage(
        change.kind === 'delete' ? 'Categoria excluída.' : 'Categoria salva.',
      );
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    mutation.mutate({ kind: 'save', id: editing?.id, name: name.trim() });
  }

  return (
    <section className="mt-8 max-w-xl" aria-labelledby="category-heading">
      <h2 id="category-heading" className="text-xl font-semibold">
        Categorias
      </h2>
      <form onSubmit={submit} className="mt-4">
        <label>
          {editing ? 'Novo nome da categoria' : 'Nome da categoria'}
          <input
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <button disabled={mutation.isPending || !name.trim()}>
          {editing ? 'Salvar categoria' : 'Criar categoria'}
        </button>
        {editing && (
          <button
            type="button"
            onClick={() => {
              setEditing(undefined);
              setName('');
            }}
          >
            Cancelar edição
          </button>
        )}
      </form>
      {message && <p role="status">{message}</p>}
      {mutation.isError && (
        <p role="alert">
          {'code' in mutation.error && mutation.error.code === '23503'
            ? 'A categoria possui registros vinculados.'
            : 'Não foi possível alterar a categoria. Tente novamente.'}
        </p>
      )}
      {categories.isPending && <p role="status">Carregando categorias…</p>}
      {categories.isError && (
        <p role="alert">
          Não foi possível carregar as categorias.{' '}
          <button onClick={() => void categories.refetch()}>
            Tentar novamente
          </button>
        </p>
      )}
      {categories.data?.length === 0 && <p>Nenhuma categoria cadastrada.</p>}
      <ul className="mt-4 space-y-2" aria-label="Categorias cadastradas">
        {categories.data?.map((category) => (
          <li
            key={category.id}
            className="flex flex-wrap items-center gap-2 rounded-lg border border-current/20 p-3"
          >
            <span className="mr-auto">
              {category.name}
              {category.active ? '' : ' · Inativa'}
            </span>
            <button
              disabled={mutation.isPending}
              onClick={() => {
                setEditing(category);
                setName(category.name);
              }}
            >
              Editar<span className="sr-only"> {category.name}</span>
            </button>
            {category.active && (
              <button
                disabled={mutation.isPending}
                onClick={() => {
                  setMessage('');
                  mutation.mutate({ kind: 'deactivate', id: category.id });
                }}
              >
                Desativar<span className="sr-only"> {category.name}</span>
              </button>
            )}
            <button
              disabled={mutation.isPending}
              onClick={() => {
                mutation.reset();
                setMessage('');
                setConfirming(category);
              }}
            >
              Excluir<span className="sr-only"> {category.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {confirming && (
        <div
          role="group"
          aria-label="Confirmar exclusão"
          className="mt-4 rounded-lg border border-current/20 p-4"
        >
          <p>
            Excluir a categoria <strong>{confirming.name}</strong>?
          </p>
          <button
            disabled={mutation.isPending}
            onClick={() =>
              mutation.mutate({ kind: 'delete', id: confirming.id })
            }
          >
            Confirmar exclusão
          </button>
          <button
            disabled={mutation.isPending}
            onClick={() => setConfirming(undefined)}
          >
            Cancelar exclusão
          </button>
        </div>
      )}
    </section>
  );
}
