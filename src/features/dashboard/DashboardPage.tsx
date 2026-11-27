import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { todayInRecife } from '../../domain/billing/cardCalendar';
import { money } from '../../domain/money';
import {
  difference,
  firstDashboardMonth,
  lastDashboardMonth,
  projectDashboard,
  type MonthTotals,
  type Occurrence,
} from '../../domain/projections/dashboard';
import { cardOptionsKey, listCardOptions } from '../cards/cardOptions';
import { categoryKey, listCategories } from '../categories/categories';
import { listPurchases, purchaseKey } from '../purchases/purchases';
import {
  listSubscriptions,
  subscriptionsKey,
} from '../subscriptions/subscriptions';
import './dashboard.css';

const monthFormat = new Intl.DateTimeFormat('pt-BR', {
  year: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const percentFormat = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});
const formatMonth = (month: string) =>
  monthFormat.format(new Date(month + '-01T00:00:00Z'));
const formatDate = (date: string) => date.split('-').reverse().join('/');
const signedMoney = (cents: number) =>
  cents > 0 ? '+' + money(cents) : money(cents);
const amountKinds = [
  ['purchase', 'Parcelas'],
  ['subscription', 'Assinaturas'],
  ['total', 'Total'],
] as const;

function Projection({ projection }: { projection: MonthTotals[] }) {
  return (
    <section className="dashboard-panel">
      <h2>Projeção de 12 meses</h2>
      <BarChart
        responsive
        style={{ width: '100%', height: 295 }}
        data={projection}
        margin={{ top: 12, right: 8, bottom: 8, left: 0 }}
        title="Compromissos previstos por mês"
      >
        <CartesianGrid
          vertical={false}
          stroke="currentColor"
          strokeOpacity={0.12}
        />
        <XAxis
          dataKey="month"
          tickFormatter={formatMonth}
          minTickGap={24}
          tick={{ fill: 'currentColor', fontSize: 11 }}
        />
        <YAxis
          tickFormatter={money}
          width="auto"
          tick={{ fill: 'currentColor', fontSize: 11 }}
        />
        <Tooltip
          labelFormatter={(value) => formatMonth(String(value))}
          formatter={(value) => money(Number(value))}
          contentStyle={{
            background: 'var(--dashboard-surface)',
            color: 'inherit',
            borderRadius: 12,
            border: 'none',
          }}
          labelStyle={{ color: 'inherit' }}
          itemStyle={{ color: 'inherit' }}
        />
        <Legend />
        <Bar
          name="Parcelas"
          dataKey="purchase"
          stackId="total"
          fill="var(--dashboard-purchase)"
          maxBarSize={42}
        />
        <Bar
          name="Assinaturas"
          dataKey="subscription"
          stackId="total"
          fill="var(--dashboard-subscription)"
          maxBarSize={42}
        />
      </BarChart>
      <div className="dashboard-table">
        <table aria-label="Projeção mensal">
          <thead>
            <tr>
              <th scope="col">Mês</th>
              {amountKinds.map(([key, label]) => (
                <th scope="col" key={key}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {projection.map((item) => (
              <tr key={item.month}>
                <th scope="row">{formatMonth(item.month)}</th>
                {amountKinds.map(([key]) => (
                  <td key={key}>{money(item[key])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Breakdown({
  title,
  values,
  names,
}: {
  title: string;
  values: ReadonlyMap<string, number>;
  names: ReadonlyMap<string, string>;
}) {
  const sorted = [...values].sort((a, b) => b[1] - a[1]);
  return (
    <section className="dashboard-panel">
      <h2>{title}</h2>
      {sorted.length ? (
        <ul className="dashboard-list">
          {sorted.map(([id, total]) => (
            <li key={id}>
              <span>{names.get(id) ?? 'Sem identificação'}</span>
              <strong>{money(total)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p>Nenhum compromisso neste mês.</p>
      )}
    </section>
  );
}

function OccurrenceList({
  title,
  rows,
  cards,
  categories,
}: {
  title: string;
  rows: Occurrence[];
  cards: ReadonlyMap<string, string>;
  categories: ReadonlyMap<string, string>;
}) {
  return (
    <section className="dashboard-panel">
      <h2>{title}</h2>
      {rows.length ? (
        <ul className="dashboard-list">
          {rows.map((row) => (
            <li
              key={
                row.id +
                (row.kind === 'subscription' ? row.chargeDate : row.number)
              }
            >
              <div>
                <strong>{row.name}</strong>
                {row.kind === 'purchase' && (
                  <span>
                    {' '}
                    · {row.number}/{row.count}
                  </span>
                )}
                <p>
                  {cards.get(row.cardId)} · {categories.get(row.categoryId)}
                </p>
                <p>
                  {row.due
                    ? 'Vencimento em ' + formatDate(row.due)
                    : 'Dia de vencimento sem histórico'}
                </p>
              </div>
              <strong>{money(row.cents)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p>Nenhum compromisso neste mês.</p>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const cards = useQuery({
    queryKey: cardOptionsKey,
    queryFn: listCardOptions,
  });
  const categories = useQuery({
    queryKey: categoryKey,
    queryFn: listCategories,
  });
  const purchases = useQuery({ queryKey: purchaseKey, queryFn: listPurchases });
  const subscriptions = useQuery({
    queryKey: subscriptionsKey,
    queryFn: listSubscriptions,
  });
  const [month, setMonth] = useState(() => todayInRecife().slice(0, 7));
  const [cardId, setCard] = useState('');
  const [categoryId, setCategory] = useState('');
  const queries = [cards, categories, purchases, subscriptions];
  if (queries.some((query) => query.isError)) {
    return (
      <p role="alert">
        Não foi possível carregar o dashboard.{' '}
        <button
          onClick={() => queries.forEach((query) => void query.refetch())}
        >
          Tentar novamente
        </button>
      </p>
    );
  }
  if (!cards.data || !categories.data || !purchases.data || !subscriptions.data)
    return <p role="status">Carregando projeções…</p>;

  const cardNames = new Map(cards.data.map((item) => [item.id, item.name]));
  const categoryNames = new Map(
    categories.data.map((item) => [item.id, item.name]),
  );
  const validMonth =
    /^\d{4}-(0[1-9]|1[0-2])$/.test(month) &&
    month >= firstDashboardMonth &&
    month <= lastDashboardMonth;
  const data = validMonth
    ? projectDashboard({
        month,
        cardId,
        categoryId,
        purchases: purchases.data,
        subscriptions: subscriptions.data,
        calendars: new Map(cards.data.map((item) => [item.id, item.calendars])),
      })
    : undefined;

  return (
    <div className="dashboard">
      <div className="dashboard-filters">
        <label>
          Mês de referência
          <input
            type="month"
            value={month}
            min={firstDashboardMonth}
            max={lastDashboardMonth}
            onChange={(event) => setMonth(event.target.value)}
          />
        </label>
        <label>
          Cartão
          <select
            aria-label="Filtrar dashboard por cartão"
            value={cardId}
            onChange={(event) => setCard(event.target.value)}
          >
            <option value="">Todos</option>
            {cards.data.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Categoria
          <select
            aria-label="Filtrar dashboard por categoria"
            value={categoryId}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">Todas</option>
            {categories.data.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!data ? (
        <p role="alert">Selecione um mês válido para consultar a projeção.</p>
      ) : (
        <>
          {data.unknownSubscriptionDates > 0 && (
            <p role="status">
              Algumas cobranças de assinatura têm vencimento indisponível e
              ficaram fora da projeção.
            </p>
          )}
          <dl className="dashboard-kpis" aria-label="Indicadores do mês">
            {(
              [
                ['Total comprometido', data.selected.total],
                ['Parcelas do mês', data.selected.purchase],
                ['Assinaturas do mês', data.selected.subscription],
                ['Saldo de parcelas futuras', data.futurePurchase],
                ['Redução por finalizações', data.reduction],
              ] as const
            ).map(([name, cents]) => (
              <div key={name} className="dashboard-panel">
                <dt>{name}</dt>
                <dd>{money(cents)}</dd>
              </div>
            ))}
          </dl>
          <Projection projection={data.projection} />
          <section className="dashboard-panel">
            <h2>Comparação com {formatMonth(data.previous.month)}</h2>
            <div className="dashboard-table">
              <table aria-label="Comparação mensal">
                <thead>
                  <tr>
                    <th scope="col">Compromisso</th>
                    <th scope="col">Mês anterior</th>
                    <th scope="col">Mês selecionado</th>
                    <th scope="col">Diferença</th>
                    <th scope="col">Variação</th>
                  </tr>
                </thead>
                <tbody>
                  {amountKinds.map(([key, label]) => {
                    const delta = difference(
                      data.selected[key],
                      data.previous[key],
                    );
                    return (
                      <tr key={key}>
                        <th scope="row">{label}</th>
                        <td>{money(data.previous[key])}</td>
                        <td>{money(data.selected[key])}</td>
                        <td>{signedMoney(delta.cents)}</td>
                        <td>
                          {delta.percentage === null
                            ? '—'
                            : percentFormat.format(delta.percentage)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          <div className="dashboard-columns">
            <Breakdown
              title="Por cartão"
              values={data.byCard}
              names={cardNames}
            />
            <Breakdown
              title="Por categoria"
              values={data.byCategory}
              names={categoryNames}
            />
            <OccurrenceList
              title="Parcelas previstas"
              rows={data.current.filter((item) => item.kind === 'purchase')}
              cards={cardNames}
              categories={categoryNames}
            />
            <OccurrenceList
              title="Assinaturas previstas"
              rows={data.current.filter((item) => item.kind === 'subscription')}
              cards={cardNames}
              categories={categoryNames}
            />
            <OccurrenceList
              title="Compras que terminam no mês"
              rows={data.ending}
              cards={cardNames}
              categories={categoryNames}
            />
          </div>
        </>
      )}
    </div>
  );
}
