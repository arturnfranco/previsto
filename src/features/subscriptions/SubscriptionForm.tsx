import { usePanelFocus } from '../usePanelFocus';
import { useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MAX_COMMITMENT_CENTS, parseCents } from '../../domain/money';
import { versionOn } from '../../domain/subscriptions/monthly';
import type { CardOption } from '../cards/cardOptions';
import {
  categoryKey,
  createCategory,
  type listCategories,
} from '../categories/categories';
import type { Subscription, SubscriptionChange } from './subscriptions';

export type SubscriptionEditor =
  { kind: 'create' } | { kind: 'schedule' | 'cancel'; value: Subscription };
type Category = Awaited<ReturnType<typeof listCategories>>[number];

export function SubscriptionForm({
  editor,
  cards,
  categories,
  today,
  busy,
  onSave,
  onClose,
}: {
  editor: SubscriptionEditor;
  cards: CardOption[];
  categories: Category[];
  today: string;
  busy: boolean;
  onSave: (change: SubscriptionChange) => void;
  onClose: () => void;
}) {
  const panelFocus = usePanelFocus();
  const cache = useQueryClient();
  const id = useId();
  const subscription = 'value' in editor ? editor.value : undefined;
  const earliest =
    subscription && subscription.start_date > today
      ? subscription.start_date
      : today;
  const [date, setDate] = useState(editor.kind === 'cancel' ? today : earliest);
  const baseline =
    subscription && versionOn(subscription.subscription_versions, date);
  const [category, setCategory] = useState('');
  const [newCategory, setNewCategory] = useState<string>();
  const [error, setError] = useState('');
  const addCategory = useMutation({
    mutationFn: createCategory,
    async onSuccess(created) {
      await cache.invalidateQueries({ queryKey: categoryKey });
      setCategory(created.id);
      setNewCategory(undefined);
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || addCategory.isPending) return;
    setError('');
    if (editor.kind === 'cancel') {
      onSave({
        kind: 'cancel',
        args: { target_subscription: editor.value.id, ends_on: date },
      });
      return;
    }
    const fields = new FormData(event.currentTarget);
    const target_card = String(fields.get('card') ?? '');
    const amount = parseCents(String(fields.get('amount') ?? ''));
    if (!amount || amount > MAX_COMMITMENT_CENTS) {
      setError('Informe um valor de R$ 0,01 a R$ 999.999,99.');
      return;
    }
    if (editor.kind === 'schedule') {
      onSave({
        kind: 'schedule',
        args: {
          target_subscription: editor.value.id,
          starts_on: date,
          target_card,
          charge_cents: amount,
        },
      });
      return;
    }
    const name = String(fields.get('name') ?? '').trim();
    if (!name) {
      setError('Informe o nome da assinatura.');
      return;
    }
    onSave({
      kind: 'create',
      args: {
        subscription_name: name,
        target_category: category,
        first_charge: date,
        target_card,
        charge_cents: amount,
        subscription_notes: String(fields.get('notes') ?? '').trim(),
      },
    });
  }

  return (
    <form ref={panelFocus} onSubmit={submit} className="!w-full !max-w-lg">
      <h2 className="font-semibold">
        {editor.kind === 'create'
          ? 'Nova assinatura mensal'
          : editor.kind === 'schedule'
            ? 'Alterar valor ou cartão'
            : 'Encerrar assinatura'}
      </h2>
      {subscription && <p>{subscription.name}</p>}
      {editor.kind === 'create' && (
        <label>
          Nome da assinatura
          <input name="name" data-initial-focus maxLength={120} required />
        </label>
      )}
      <label>
        {editor.kind === 'create'
          ? 'Data da primeira cobrança'
          : editor.kind === 'schedule'
            ? 'Data de vigência'
            : 'Primeiro dia sem cobrança'}
        <input
          type="date"
          data-initial-focus={editor.kind !== 'create' ? '' : undefined}
          required
          value={date}
          min={editor.kind === 'schedule' ? earliest : '0001-01-01'}
          max="9999-12-31"
          onChange={(event) => setDate(event.target.value)}
        />
      </label>
      {editor.kind !== 'cancel' && (
        <div
          key={editor.kind === 'schedule' ? date : 'create'}
          className="grid gap-3"
        >
          <label>
            <span id={id + '-card'}>Cartão da assinatura</span>
            <select
              name="card"
              aria-labelledby={id + '-card'}
              required
              defaultValue={baseline?.card_id ?? ''}
            >
              <option value="">Selecione</option>
              {cards
                .filter((card) => card.active || card.id === baseline?.card_id)
                .map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                    {card.active ? '' : ' (inativo)'}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Valor por cobrança (R$)
            <input
              name="amount"
              inputMode="decimal"
              required
              defaultValue={
                baseline
                  ? (baseline.amount_cents / 100).toFixed(2).replace('.', ',')
                  : ''
              }
            />
          </label>
        </div>
      )}
      {editor.kind === 'create' && (
        <>
          <label>
            <span id={id + '-category'}>Categoria da assinatura</span>
            <select
              required
              value={category}
              aria-labelledby={id + '-category'}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="">Selecione</option>
              {categories
                .filter((item) => item.active)
                .map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.name}
                  </option>
                ))}
            </select>
          </label>
          {newCategory === undefined ? (
            <button type="button" onClick={() => setNewCategory('')}>
              Nova categoria
            </button>
          ) : (
            <div className="grid gap-2">
              <label>
                Nome da nova categoria
                <input
                  value={newCategory}
                  maxLength={120}
                  onChange={(event) => setNewCategory(event.target.value)}
                />
              </label>
              <button
                type="button"
                disabled={!newCategory.trim() || addCategory.isPending}
                onClick={() => addCategory.mutate(newCategory.trim())}
              >
                Criar e selecionar categoria
              </button>
              <button
                type="button"
                disabled={addCategory.isPending}
                onClick={() => {
                  addCategory.reset();
                  setNewCategory(undefined);
                }}
              >
                Cancelar nova categoria
              </button>
              {addCategory.isError && (
                <p role="alert">Não foi possível criar a categoria.</p>
              )}
            </div>
          )}
          <label>
            Observações
            <textarea name="notes" maxLength={1000} />
          </label>
        </>
      )}
      {editor.kind === 'cancel' && (
        <p>Cobranças anteriores à data informada serão preservadas.</p>
      )}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy || addCategory.isPending}>
        {editor.kind === 'cancel'
          ? 'Confirmar encerramento'
          : editor.kind === 'schedule'
            ? 'Salvar alteração'
            : 'Salvar assinatura'}
      </button>
      <button
        type="button"
        disabled={busy || addCategory.isPending}
        onClick={onClose}
      >
        Voltar
      </button>
    </form>
  );
}
