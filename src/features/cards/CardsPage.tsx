import { usePanelFocus } from '../usePanelFocus';
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { calendarOn, todayInRecife } from '../../domain/billing/cardCalendar';
import { client } from '../../lib/supabase/client';

const cardsKey = ['cards'] as const;

async function listCards() {
  if (!client) throw new Error('Supabase client is unavailable.');
  const { data, error } = await client
    .from('cards')
    .select(
      'id, name, institution, color, active, card_calendars(effective_from, due_day, closing_lead_days)',
    );
  if (error) throw error;
  return data;
}

type Card = Awaited<ReturnType<typeof listCards>>[number];
type Details = { name: string; institution: string; color: string };
type Schedule = { date: string; dueDay: number; lead: number };
type Change =
  | { kind: 'create'; details: Details; schedule: Schedule }
  | { kind: 'edit'; id: string; details: Details }
  | { kind: 'schedule'; id: string; schedule: Schedule }
  | { kind: 'deactivate' | 'delete'; id: string };

async function changeCard(change: Change) {
  if (!client) throw new Error('Supabase client is unavailable.');
  if (change.kind === 'create') {
    const { details, schedule } = change;
    const { error } = await client.rpc('create_card', {
      card_name: details.name,
      institution_name: details.institution,
      card_color: details.color,
      known_since: schedule.date,
      day_of_month: schedule.dueDay,
      lead_days: schedule.lead,
    });
    if (error) throw error;
    return;
  }
  if (change.kind === 'schedule') {
    const { error } = await client.rpc('schedule_card_calendar', {
      target_card: change.id,
      starts_on: change.schedule.date,
      day_of_month: change.schedule.dueDay,
      lead_days: change.schedule.lead,
    });
    if (error) throw error;
    return;
  }
  const table = client.from('cards');
  const query =
    change.kind === 'delete'
      ? table.delete()
      : table.update(
          change.kind === 'edit' ? change.details : { active: false },
        );
  const { error } = await query.eq('id', change.id).select('id').single();
  if (error) throw error;
}

function changeError(error: Error) {
  const code = 'code' in error ? error.code : undefined;
  if (code === '23505')
    return 'Já existe um calendário com essa data de vigência.';
  if (code === '23503') return 'O cartão possui registros vinculados.';
  if (code === '23514') return 'Confira os campos e a data de vigência.';
  return 'Não foi possível alterar o cartão. Tente novamente.';
}

function formatDate(value: string) {
  return value.split('-').reverse().join('/');
}

export function CardsPage() {
  const panelFocus = usePanelFocus();
  const cache = useQueryClient();
  const cards = useQuery({ queryKey: cardsKey, queryFn: listCards });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [order, setOrder] = useState('name');
  const [form, setForm] = useState<
    { kind: 'create' } | { kind: 'edit' | 'schedule'; card: Card }
  >();
  const [confirming, setConfirming] = useState<Card>();
  const [message, setMessage] = useState('');
  const today = todayInRecife();
  const visible = cards.data
    ?.filter(
      (card) =>
        (status === 'all' || card.active === (status === 'active')) &&
        (card.name + ' ' + card.institution)
          .toLocaleLowerCase('pt-BR')
          .includes(search.trim().toLocaleLowerCase('pt-BR')),
    )
    .sort(
      (a, b) =>
        (order === 'institution'
          ? a.institution.localeCompare(b.institution, 'pt-BR')
          : 0) || a.name.localeCompare(b.name, 'pt-BR'),
    );

  const mutation = useMutation({
    mutationFn: changeCard,
    async onSuccess(_result, change) {
      await cache.invalidateQueries({ queryKey: cardsKey });
      setForm(undefined);
      setConfirming(undefined);
      setMessage(
        change.kind === 'delete'
          ? 'Cartão excluído.'
          : change.kind === 'schedule'
            ? 'Calendário agendado.'
            : change.kind === 'deactivate'
              ? 'Cartão desativado.'
              : 'Cartão salvo.',
      );
    },
  });

  function resetFeedback() {
    mutation.reset();
    setMessage('');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || mutation.isPending) return;
    const data = new FormData(event.currentTarget);
    const details = {
      name: String(data.get('name') ?? '').trim(),
      institution: String(data.get('institution') ?? '').trim(),
      color: String(data.get('color') ?? ''),
    };
    const schedule = {
      date: String(data.get('date') ?? ''),
      dueDay: Number(data.get('dueDay')),
      lead: Number(data.get('lead')),
    };
    if (form.kind === 'create')
      mutation.mutate({ kind: 'create', details, schedule });
    if (form.kind === 'edit')
      mutation.mutate({ kind: 'edit', id: form.card.id, details });
    if (form.kind === 'schedule')
      mutation.mutate({ kind: 'schedule', id: form.card.id, schedule });
  }

  const selected = form && 'card' in form ? form.card : undefined;
  const current =
    selected &&
    calendarOn(
      selected.card_calendars.map((row) => ({
        effectiveFrom: row.effective_from,
        dueDay: row.due_day,
        closingLeadDays: row.closing_lead_days,
      })),
      today,
    );

  return (
    <section className="mt-4 max-w-4xl space-y-4">
      <button
        disabled={mutation.isPending}
        onClick={() => {
          resetFeedback();
          setConfirming(undefined);
          setForm({ kind: 'create' });
        }}
      >
        Novo cartão
      </button>
      {form && (
        <form
          ref={panelFocus}
          key={form.kind + (selected?.id ?? '')}
          onSubmit={submit}
        >
          <h2 className="font-semibold">
            {form.kind === 'schedule'
              ? 'Agendar calendário'
              : form.kind === 'create'
                ? 'Novo cartão'
                : 'Editar cartão'}
          </h2>
          {form.kind !== 'schedule' && (
            <>
              <label>
                Nome
                <input
                  name="name"
                  data-initial-focus
                  defaultValue={selected?.name}
                  required
                  maxLength={120}
                />
              </label>
              <label>
                Instituição financeira
                <input
                  name="institution"
                  defaultValue={selected?.institution}
                  required
                  maxLength={120}
                />
              </label>
              <label>
                Cor
                <input
                  name="color"
                  type="color"
                  defaultValue={selected?.color ?? '#176547'}
                  required
                />
              </label>
            </>
          )}
          {form.kind !== 'edit' && (
            <>
              <label>
                Dia do vencimento
                <input
                  name="dueDay"
                  data-initial-focus={form.kind === 'schedule' ? '' : undefined}
                  type="number"
                  min={1}
                  max={31}
                  step={1}
                  defaultValue={current?.dueDay}
                  required
                />
              </label>
              <label>
                Dias corridos antes do vencimento em que a fatura fecha
                <input
                  name="lead"
                  type="number"
                  min={1}
                  step={1}
                  max={2147483647}
                  defaultValue={current?.closingLeadDays}
                  required
                />
              </label>
              <label>
                {form.kind === 'create'
                  ? 'Calendário conhecido desde'
                  : 'Data de vigência'}
                <input
                  name="date"
                  type="date"
                  defaultValue={today}
                  min={form.kind === 'schedule' ? today : undefined}
                  max={form.kind === 'create' ? today : undefined}
                  required
                />
              </label>
              {form.kind === 'create' && (
                <p className="text-sm">
                  Se você conhece o calendário de meses anteriores, informe
                  desde quando ele valia.
                </p>
              )}
            </>
          )}
          <button disabled={mutation.isPending}>
            {form.kind === 'schedule' ? 'Salvar calendário' : 'Salvar cartão'}
          </button>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() => {
              setForm(undefined);
              resetFeedback();
            }}
          >
            Cancelar
          </button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
      {mutation.isError && <p role="alert">{changeError(mutation.error)}</p>}
      <div className="flex flex-wrap gap-4">
        <label>
          Buscar cartões
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          Situação
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">Todos</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        </label>
        <label>
          Ordenar por
          <select
            value={order}
            onChange={(event) => setOrder(event.target.value)}
          >
            <option value="name">Nome</option>
            <option value="institution">Instituição</option>
          </select>
        </label>
      </div>
      {cards.isPending && <p role="status">Carregando cartões…</p>}
      {cards.isError && (
        <p role="alert">
          Não foi possível carregar os cartões.{' '}
          <button onClick={() => void cards.refetch()}>Tentar novamente</button>
        </p>
      )}
      {cards.data?.length === 0 && (
        <p>
          Cadastre seu primeiro cartão para organizar as compras e assinaturas
          previstas.
        </p>
      )}
      {cards.data?.length && visible?.length === 0 ? (
        <p>Nenhum cartão corresponde aos filtros.</p>
      ) : null}
      <ul className="space-y-3" aria-label="Cartões cadastrados">
        {visible?.map((card) => (
          <li
            key={card.id}
            className="space-y-3 rounded-lg border border-current/20 p-4"
          >
            <h2 className="flex items-center gap-2 font-semibold">
              <span
                aria-hidden="true"
                className="size-3 rounded-full"
                style={{ backgroundColor: card.color }}
              />
              {card.name}
            </h2>
            <p>
              {card.institution} · {card.active ? 'Ativo' : 'Inativo'}
            </p>
            <details>
              <summary>Histórico de calendários</summary>
              <ul className="mt-2 space-y-1">
                {[...card.card_calendars]
                  .sort((a, b) =>
                    a.effective_from.localeCompare(b.effective_from),
                  )
                  .map((calendar) => (
                    <li key={calendar.effective_from}>
                      {formatDate(calendar.effective_from)} · Vence dia{' '}
                      {calendar.due_day} · Fecha {calendar.closing_lead_days}{' '}
                      dias antes
                      {calendar.effective_from > today ? ' · Agendado' : ''}
                    </li>
                  ))}
              </ul>
            </details>
            <div className="flex flex-wrap gap-2">
              <button
                disabled={mutation.isPending}
                onClick={() => {
                  resetFeedback();
                  setConfirming(undefined);
                  setForm({ kind: 'edit', card });
                }}
              >
                Editar<span className="sr-only"> {card.name}</span>
              </button>
              <button
                disabled={mutation.isPending}
                onClick={() => {
                  resetFeedback();
                  setConfirming(undefined);
                  setForm({ kind: 'schedule', card });
                }}
              >
                Agendar calendário
                <span className="sr-only"> para {card.name}</span>
              </button>
              {card.active && (
                <button
                  disabled={mutation.isPending}
                  onClick={() => {
                    setMessage('');
                    mutation.mutate({ kind: 'deactivate', id: card.id });
                  }}
                >
                  Desativar<span className="sr-only"> {card.name}</span>
                </button>
              )}
              <button
                disabled={mutation.isPending}
                onClick={() => {
                  resetFeedback();
                  setForm(undefined);
                  setConfirming(card);
                }}
              >
                Excluir<span className="sr-only"> {card.name}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      {confirming && (
        <div
          role="group"
          aria-label="Confirmar exclusão do cartão"
          ref={panelFocus}
          className="space-y-2 rounded-lg border border-current/20 p-4"
        >
          <p>
            Excluir o cartão <strong>{confirming.name}</strong> e seu
            calendário?
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              disabled={mutation.isPending}
              onClick={() =>
                mutation.mutate({ kind: 'delete', id: confirming.id })
              }
            >
              Confirmar exclusão
            </button>
            <button
              data-initial-focus
              disabled={mutation.isPending}
              onClick={() => {
                setConfirming(undefined);
                resetFeedback();
              }}
            >
              Cancelar exclusão
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
