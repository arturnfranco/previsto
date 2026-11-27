import { usePanelFocus } from '../usePanelFocus';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { todayInRecife } from '../../domain/billing/cardCalendar';
import {
  purchaseProgress,
  purchaseSchedule,
} from '../../domain/purchases/installments';
import { categoryKey, listCategories } from '../categories/categories';
import { PurchaseForm } from './PurchaseForm';
import {
  deletePurchase,
  listPurchases,
  purchaseKey,
  type Purchase,
} from './purchases';

import { money } from '../../domain/money';
import { cardOptionsKey, listCardOptions } from '../cards/cardOptions';

const statusLabels = {
  future: 'Futura',
  ongoing: 'Em andamento',
  completed: 'Concluída',
};
const formatDate = (value: string) => value.split('-').reverse().join('/');

export function PurchasesPage() {
  const panelFocus = usePanelFocus();
  const cache = useQueryClient();
  const purchases = useQuery({ queryKey: purchaseKey, queryFn: listPurchases });
  const cards = useQuery({
    queryKey: cardOptionsKey,
    queryFn: listCardOptions,
  });
  const categories = useQuery({
    queryKey: categoryKey,
    queryFn: listCategories,
  });
  const [editor, setEditor] = useState<{ purchase?: Purchase }>();
  const [confirming, setConfirming] = useState<Purchase>();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [cardFilter, setCardFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sort, setSort] = useState('month');
  const [message, setMessage] = useState('');
  const now = todayInRecife().slice(0, 7);
  const remove = useMutation({
    mutationFn: deletePurchase,
    async onSuccess() {
      await cache.invalidateQueries({ queryKey: purchaseKey });
      setConfirming(undefined);
      setMessage('Compra excluída.');
    },
  });

  const queries = [purchases, cards, categories];
  if (queries.some((query) => query.isError)) {
    return (
      <p role="alert">
        Não foi possível carregar as compras.{' '}
        <button
          onClick={() => queries.forEach((query) => void query.refetch())}
        >
          Tentar novamente
        </button>
      </p>
    );
  }
  if (!purchases.data || !cards.data || !categories.data)
    return <p role="status">Carregando compras…</p>;

  const rows = purchases.data
    .map((purchase) => {
      const card = cards.data.find((item) => item.id === purchase.card_id);
      const category = categories.data.find(
        (item) => item.id === purchase.category_id,
      );
      const schedule = purchaseSchedule(
        purchase.total_amount_cents,
        purchase.installment_count,
        purchase.first_invoice_month.slice(0, 7),
        card?.calendars ?? [],
      );
      return {
        purchase,
        card,
        category,
        schedule,
        progress: purchaseProgress(schedule, now),
      };
    })
    .filter(
      (row) =>
        (!status || row.progress.status === status) &&
        (!cardFilter || row.purchase.card_id === cardFilter) &&
        (!categoryFilter || row.purchase.category_id === categoryFilter) &&
        row.purchase.description
          .toLocaleLowerCase('pt-BR')
          .includes(search.trim().toLocaleLowerCase('pt-BR')),
    )
    .sort((a, b) => {
      if (sort === 'name')
        return a.purchase.description.localeCompare(
          b.purchase.description,
          'pt-BR',
        );
      if (sort === 'total')
        return b.purchase.total_amount_cents - a.purchase.total_amount_cents;
      return b.purchase.first_invoice_month.localeCompare(
        a.purchase.first_invoice_month,
      );
    });
  const canCreate = cards.data.some((card) => card.active);

  return (
    <section className="mt-4 max-w-4xl space-y-4">
      <button
        disabled={!canCreate || remove.isPending}
        onClick={() => {
          setEditor({});
          setConfirming(undefined);
          setMessage('');
        }}
      >
        Nova compra
      </button>
      {!canCreate && <p>Cadastre um cartão ativo para registrar uma compra.</p>}
      {editor && (
        <PurchaseForm
          key={editor.purchase?.id ?? 'new'}
          purchase={editor.purchase}
          cards={cards.data}
          categories={categories.data}
          onClose={() => setEditor(undefined)}
          onSaved={() => {
            setEditor(undefined);
            setMessage('Compra salva.');
          }}
        />
      )}
      {message && <p role="status">{message}</p>}
      <div className="flex flex-wrap gap-4">
        <label>
          Buscar compras
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          Status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Todos</option>
            {Object.entries(statusLabels).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label>
          Filtrar por cartão
          <select
            value={cardFilter}
            onChange={(event) => setCardFilter(event.target.value)}
          >
            <option value="">Todos</option>
            {cards.data.map((card) => (
              <option key={card.id} value={card.id}>
                {card.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Filtrar por categoria
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="">Todas</option>
            {categories.data.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ordenar compras
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="month">Mês inicial mais recente</option>
            <option value="name">Descrição</option>
            <option value="total">Maior valor total</option>
          </select>
        </label>
      </div>
      {rows.length === 0 && (
        <p>
          {purchases.data.length
            ? 'Nenhuma compra corresponde aos filtros.'
            : 'Nenhuma compra cadastrada.'}
        </p>
      )}
      <ul aria-label="Compras cadastradas" className="space-y-3">
        {rows.map(({ purchase, card, category, schedule, progress }) => (
          <li
            key={purchase.id}
            className="space-y-3 rounded-lg border border-current/20 p-4"
          >
            <h2 className="font-semibold">{purchase.description}</h2>
            <p>
              {card?.name} · {category?.name} · {statusLabels[progress.status]}
            </p>
            <p>
              {money(purchase.total_amount_cents)} ·{' '}
              {purchase.installment_count} parcelas · {progress.reached}/
              {purchase.installment_count} previstas até este mês
            </p>
            {progress.reference && (
              <p>
                Parcela de referência: {progress.reference.number}/
                {purchase.installment_count} ·{' '}
                {formatDate(progress.reference.month)}
              </p>
            )}
            <p>Saldo restante previsto: {money(progress.remaining)}</p>
            <details>
              <summary>Cronograma de {purchase.description}</summary>
              <ol className="mt-2 space-y-1">
                {schedule.map((item) => (
                  <li key={item.month}>
                    {item.number}/{purchase.installment_count} ·{' '}
                    {formatDate(item.due ?? item.month)} · {money(item.cents)}
                    {!item.due && ' · Dia de vencimento sem histórico'}
                  </li>
                ))}
              </ol>
            </details>
            <div className="flex flex-wrap gap-2">
              <button
                disabled={remove.isPending}
                onClick={() => {
                  setEditor({ purchase });
                  setConfirming(undefined);
                  setMessage('');
                }}
              >
                Editar<span className="sr-only"> {purchase.description}</span>
              </button>
              <button
                disabled={remove.isPending}
                onClick={() => {
                  setEditor(undefined);
                  remove.reset();
                  setConfirming(purchase);
                  setMessage('');
                }}
              >
                Excluir<span className="sr-only"> {purchase.description}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      {confirming && (
        <div
          role="group"
          aria-label="Confirmar exclusão da compra"
          ref={panelFocus}
          className="space-y-2 rounded-lg border border-current/20 p-4"
        >
          <p>
            Excluir <strong>{confirming.description}</strong> e todas as
            parcelas previstas?
          </p>
          {remove.isError && (
            <p role="alert">
              Não foi possível excluir a compra. Tente novamente.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              disabled={remove.isPending}
              onClick={() => remove.mutate(confirming.id)}
            >
              Confirmar exclusão
            </button>
            <button
              data-initial-focus
              disabled={remove.isPending}
              onClick={() => setConfirming(undefined)}
            >
              Cancelar exclusão
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
