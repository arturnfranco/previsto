import { usePanelFocus } from '../usePanelFocus';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  dueDate,
  shiftMonth,
  todayInRecife,
} from '../../domain/billing/cardCalendar';
import { money } from '../../domain/money';
import { monthlyCharges, versionOn } from '../../domain/subscriptions/monthly';
import { cardOptionsKey, listCardOptions } from '../cards/cardOptions';
import { categoryKey, listCategories } from '../categories/categories';
import { SubscriptionForm, type SubscriptionEditor } from './SubscriptionForm';
import {
  changeSubscription,
  listSubscriptions,
  subscriptionsKey,
  type Subscription,
} from './subscriptions';

const formatDate = (value: string) => value.split('-').reverse().join('/');

function chargeWindow(month: string) {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1;
  const before = Math.min(2, index - 12);
  const after = Math.min(2, 9999 * 12 + 11 - index);
  return {
    from: shiftMonth(month, -before) + '-01',
    through: dueDate(shiftMonth(month, after), 31),
  };
}

export function SubscriptionsPage() {
  const panelFocus = usePanelFocus();
  const cache = useQueryClient();
  const subscriptions = useQuery({
    queryKey: subscriptionsKey,
    queryFn: listSubscriptions,
  });
  const cards = useQuery({
    queryKey: cardOptionsKey,
    queryFn: listCardOptions,
  });
  const categories = useQuery({
    queryKey: categoryKey,
    queryFn: listCategories,
  });
  const [editor, setEditor] = useState<SubscriptionEditor>();
  const [confirming, setConfirming] = useState<Subscription>();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [order, setOrder] = useState('name');
  const [message, setMessage] = useState('');
  const today = todayInRecife();
  const mutation = useMutation({
    mutationFn: changeSubscription,
    async onSuccess(_result, change) {
      await cache.invalidateQueries({ queryKey: subscriptionsKey });
      setEditor(undefined);
      setConfirming(undefined);
      setMessage(
        {
          create: 'Assinatura salva.',
          schedule: 'Alteração registrada.',
          cancel: 'Encerramento registrado.',
          delete: 'Assinatura excluída.',
        }[change.kind],
      );
    },
  });
  function open(next?: SubscriptionEditor, deletion?: Subscription) {
    setEditor(next);
    setConfirming(deletion);
    setMessage('');
    mutation.reset();
  }
  const queries = [subscriptions, cards, categories];
  if (queries.some((query) => query.isError))
    return (
      <p role="alert">
        Não foi possível carregar as assinaturas.{' '}
        <button
          onClick={() => queries.forEach((query) => void query.refetch())}
        >
          Tentar novamente
        </button>
      </p>
    );
  if (!subscriptions.data || !cards.data || !categories.data)
    return <p role="status">Carregando assinaturas…</p>;

  const cardNames = new Map(cards.data.map((card) => [card.id, card.name]));
  const categoryNames = new Map(
    categories.data.map((category) => [category.id, category.name]),
  );
  const calendars = new Map(
    cards.data.map((card) => [card.id, card.calendars]),
  );
  const canCreate = cards.data.some((card) => card.active);
  const rows = subscriptions.data
    .map((value) => {
      const ended = value.end_date !== null && value.end_date <= today;
      const date = ended
        ? (value.end_date ?? today)
        : value.start_date > today
          ? value.start_date
          : today;
      const lastKnown =
        versionOn(value.subscription_versions, date) ??
        versionOn(value.subscription_versions, value.start_date);
      const { from, through } = chargeWindow(date.slice(0, 7));
      return { value, ended, lastKnown, from, through };
    })
    .filter(
      ({ value, ended }) =>
        (!filter || ended === (filter === 'ended')) &&
        value.name
          .toLocaleLowerCase('pt-BR')
          .includes(search.trim().toLocaleLowerCase('pt-BR')),
    )
    .sort((a, b) =>
      order === 'start'
        ? b.value.start_date.localeCompare(a.value.start_date)
        : order === 'amount'
          ? (b.lastKnown?.amount_cents ?? 0) - (a.lastKnown?.amount_cents ?? 0)
          : a.value.name.localeCompare(b.value.name, 'pt-BR'),
    );

  const code =
    mutation.error && 'code' in mutation.error
      ? mutation.error.code
      : undefined;
  return (
    <section className="mt-4 max-w-4xl space-y-4">
      <button
        disabled={!canCreate || mutation.isPending}
        onClick={() => open({ kind: 'create' })}
      >
        Nova assinatura
      </button>
      {!canCreate && (
        <p>Cadastre um cartão ativo para registrar uma assinatura.</p>
      )}
      {editor && (
        <SubscriptionForm
          key={editor.kind + ('value' in editor ? editor.value.id : '')}
          editor={editor}
          cards={cards.data}
          categories={categories.data}
          today={today}
          busy={mutation.isPending}
          onSave={(change) => mutation.mutate(change)}
          onClose={() => open()}
        />
      )}
      {message && <p role="status">{message}</p>}
      {mutation.isError && (
        <p role="alert">
          {code === '23505'
            ? 'Já existe uma versão com essa data de vigência.'
            : 'Não foi possível salvar a alteração. Confira a data, o valor e os vínculos.'}
        </p>
      )}
      <div className="flex flex-wrap gap-4">
        <label>
          Buscar assinaturas
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          Situação da assinatura
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">Todas</option>
            <option value="active">Ativas e futuras</option>
            <option value="ended">Encerradas</option>
          </select>
        </label>
        <label>
          Ordenar assinaturas
          <select
            value={order}
            onChange={(event) => setOrder(event.target.value)}
          >
            <option value="name">Nome</option>
            <option value="start">Início mais recente</option>
            <option value="amount">Maior valor</option>
          </select>
        </label>
      </div>
      {rows.length === 0 && (
        <p>
          {subscriptions.data.length
            ? 'Nenhuma assinatura corresponde aos filtros.'
            : 'Nenhuma assinatura cadastrada.'}
        </p>
      )}
      <ul aria-label="Assinaturas cadastradas" className="space-y-3">
        {rows.map(({ value, ended, lastKnown, from, through }) => {
          const charges = monthlyCharges(value, from, through, calendars);
          return (
            <li
              key={value.id}
              className="space-y-3 rounded-lg border border-current/20 p-4"
            >
              <h2 className="font-semibold">{value.name}</h2>
              <p>
                {categoryNames.get(value.category_id)} ·{' '}
                {ended
                  ? 'Encerrada'
                  : value.start_date > today
                    ? 'Futura'
                    : 'Ativa'}
              </p>
              {lastKnown && (
                <p>
                  {money(lastKnown.amount_cents)} por mês ·{' '}
                  {cardNames.get(lastKnown.card_id)}
                </p>
              )}
              <p>
                Primeira cobrança em {formatDate(value.start_date)}
                {value.end_date &&
                  ' · Primeiro dia sem cobrança em ' +
                    formatDate(value.end_date)}
              </p>
              {value.notes && <p>{value.notes}</p>}
              <details>
                <summary>Histórico de valor e cartão</summary>
                <ul className="mt-2 space-y-1">
                  {[...value.subscription_versions]
                    .sort((a, b) =>
                      a.effective_from.localeCompare(b.effective_from),
                    )
                    .map((version) => (
                      <li key={version.effective_from}>
                        {formatDate(version.effective_from)} ·{' '}
                        {money(version.amount_cents)} ·{' '}
                        {cardNames.get(version.card_id)}
                      </li>
                    ))}
                </ul>
              </details>
              <details>
                <summary>
                  Cobranças previstas de {formatDate(from.slice(0, 7))} a{' '}
                  {formatDate(through.slice(0, 7))}
                </summary>
                {charges.length ? (
                  <ul className="mt-2 space-y-1">
                    {charges.map((charge) => (
                      <li key={charge.chargeDate}>
                        {formatDate(charge.chargeDate)} · {money(charge.cents)}{' '}
                        · {cardNames.get(charge.cardId)} ·{' '}
                        {charge.paymentDate
                          ? 'Vencimento em ' + formatDate(charge.paymentDate)
                          : 'Vencimento indisponível'}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Nenhuma cobrança prevista nesse período.</p>
                )}
              </details>
              <div className="flex flex-wrap gap-2">
                {!ended && (
                  <button
                    disabled={mutation.isPending}
                    onClick={() => open({ kind: 'schedule', value })}
                  >
                    Alterar valor ou cartão
                    <span className="sr-only"> de {value.name}</span>
                  </button>
                )}
                {!value.end_date && (
                  <button
                    disabled={mutation.isPending}
                    onClick={() => open({ kind: 'cancel', value })}
                  >
                    Encerrar<span className="sr-only"> {value.name}</span>
                  </button>
                )}
                <button
                  disabled={mutation.isPending}
                  onClick={() => open(undefined, value)}
                >
                  Excluir<span className="sr-only"> {value.name}</span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {confirming && (
        <div
          role="group"
          aria-label="Confirmar exclusão da assinatura"
          ref={panelFocus}
          className="space-y-2 rounded-lg border border-current/20 p-4"
        >
          <p>
            Excluir <strong>{confirming.name}</strong> e todo o seu histórico de
            cobranças?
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
              onClick={() => open()}
            >
              Cancelar exclusão
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
