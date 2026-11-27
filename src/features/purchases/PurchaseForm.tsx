import { usePanelFocus } from '../usePanelFocus';
import { useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  shiftMonth,
  suggestFirstPaymentMonth,
} from '../../domain/billing/cardCalendar';
import {
  firstMonthFromReference,
  splitInstallments,
} from '../../domain/purchases/installments';
import {
  categoryKey,
  createCategory,
  type listCategories,
} from '../categories/categories';
import { purchaseKey, savePurchase, type Purchase } from './purchases';

import { money, parseCents } from '../../domain/money';
import type { CardOption } from '../cards/cardOptions';

type Category = Awaited<ReturnType<typeof listCategories>>[number];
export function PurchaseForm({
  purchase,
  cards,
  categories,
  onClose,
  onSaved,
}: {
  purchase?: Purchase;
  cards: CardOption[];
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const panelFocus = usePanelFocus();
  const cache = useQueryClient();
  const fieldId = useId();
  const [mode, setMode] = useState(
    purchase && !purchase.purchase_date ? 'reference' : 'date',
  );
  const [date, setDate] = useState(purchase?.purchase_date ?? '');
  const [month, setMonth] = useState(
    purchase?.first_invoice_month.slice(0, 7) ?? '',
  );
  const [reference, setReference] = useState('1');
  const [card, setCard] = useState(purchase?.card_id ?? '');
  const [category, setCategory] = useState(purchase?.category_id ?? '');
  const [count, setCount] = useState(String(purchase?.installment_count ?? 2));
  const [amountKind, setAmountKind] = useState('total');
  const [amount, setAmount] = useState(
    purchase
      ? (purchase.total_amount_cents / 100).toFixed(2).replace('.', ',')
      : '',
  );
  const [newCategory, setNewCategory] = useState<string>();
  const [message, setMessage] = useState('');
  const [suggestionNotice, setSuggestionNotice] = useState('');
  const save = useMutation({
    mutationFn: savePurchase,
    async onSuccess() {
      await cache.invalidateQueries({ queryKey: purchaseKey });
      onSaved();
    },
  });
  const addCategory = useMutation({
    mutationFn: createCategory,
    async onSuccess(created) {
      await cache.invalidateQueries({ queryKey: categoryKey });
      setCategory(created.id);
      setNewCategory(undefined);
    },
  });
  const usableCards = cards.filter(
    (item) => item.active || item.id === purchase?.card_id,
  );
  const usableCategories = categories.filter(
    (item) => item.active || item.id === purchase?.category_id,
  );
  const cents = parseCents(amount);
  const total =
    cents === undefined
      ? undefined
      : amountKind === 'total'
        ? cents
        : cents * Number(count);
  let preview: string | undefined;
  if (total !== undefined) {
    try {
      const installments = splitInstallments(total, Number(count));
      const first = installments[0] ?? 0;
      const last = installments.at(-1) ?? 0;
      preview =
        'Total ' +
        money(total) +
        ' · ' +
        (first === last ? money(first) : money(last) + ' a ' + money(first)) +
        ' por parcela';
    } catch {
      /* Report invalid input when the form is submitted. */
    }
  }

  function suggest(nextDate: string, nextCard: string) {
    if (!nextDate || !nextCard) {
      setSuggestionNotice('');
      return;
    }
    try {
      const suggested = suggestFirstPaymentMonth(
        nextDate,
        cards.find((item) => item.id === nextCard)?.calendars ?? [],
      );
      if (!suggested) {
        setSuggestionNotice(
          'O calendário dessa data é desconhecido. Informe o mês da primeira parcela.',
        );
        return;
      }
      setMonth(suggested);
      setReference('1');
      setSuggestionNotice(
        'Confirme ou ajuste o mês sugerido para a primeira parcela.',
      );
    } catch {
      setSuggestionNotice(
        'Confira a data e o calendário. Você pode informar o mês manualmente.',
      );
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    save.reset();
    try {
      const fields = new FormData(event.currentTarget);
      const description = String(fields.get('description') ?? '').trim();
      if (!description) throw new Error('Informe a descrição da compra.');
      if (total === undefined)
        throw new Error('Informe um valor com até duas casas decimais.');
      splitInstallments(total, Number(count));
      const first =
        mode === 'reference'
          ? firstMonthFromReference(month, Number(reference), Number(count))
          : shiftMonth(month, 0);
      shiftMonth(first, Number(count) - 1);
      save.mutate({
        id: purchase?.id,
        input: {
          description,
          card_id: card,
          category_id: category,
          total_amount_cents: total,
          installment_count: Number(count),
          first_invoice_month: first + '-01',
          purchase_date: date || null,
          notes: String(fields.get('notes') ?? '').trim() || null,
        },
      });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Confira os dados da compra.',
      );
    }
  }

  return (
    <form ref={panelFocus} className="!w-full !max-w-2xl" onSubmit={submit}>
      <h2 className="font-semibold">
        {purchase ? 'Editar compra' : 'Nova compra parcelada'}
      </h2>
      <label>
        Descrição
        <input
          name="description"
          data-initial-focus
          required
          maxLength={120}
          defaultValue={purchase?.description}
        />
      </label>
      <label>
        <span id={fieldId + '-card'}>Cartão</span>
        <select
          aria-labelledby={fieldId + '-card'}
          required
          value={card}
          onChange={(event) => {
            setCard(event.target.value);
            if (mode === 'date') suggest(date, event.target.value);
          }}
        >
          <option value="">Selecione</option>
          {usableCards.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
              {item.active ? '' : ' (inativo)'}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span id={fieldId + '-category'}>Categoria</span>
        <select
          aria-labelledby={fieldId + '-category'}
          required
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="">Selecione</option>
          {usableCategories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
              {item.active ? '' : ' (inativa)'}
            </option>
          ))}
        </select>
      </label>
      {newCategory === undefined ? (
        <button type="button" onClick={() => setNewCategory('')}>
          Nova categoria
        </button>
      ) : (
        <div className="grid gap-2 rounded-lg border border-current/20 p-3">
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
        Quantidade de parcelas
        <input
          type="number"
          min={2}
          max={120}
          required
          value={count}
          onChange={(event) => setCount(event.target.value)}
        />
      </label>
      <label>
        Forma de informar o valor
        <select
          value={amountKind}
          onChange={(event) => setAmountKind(event.target.value)}
        >
          <option value="total">Valor total</option>
          <option value="individual">Valor de cada parcela</option>
        </select>
      </label>
      <label>
        {amountKind === 'total'
          ? 'Valor total (R$)'
          : 'Valor de cada parcela (R$)'}
        <input
          inputMode="decimal"
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </label>
      {preview && <output>{preview}</output>}
      <label>
        Como informar o calendário
        <select
          value={mode}
          onChange={(event) => {
            if (mode === 'reference' && month) {
              try {
                setMonth(
                  firstMonthFromReference(
                    month,
                    Number(reference),
                    Number(count),
                  ),
                );
              } catch {
                setMonth('');
              }
            }
            setMode(event.target.value);
            setSuggestionNotice('');
            setReference('1');
          }}
        >
          <option value="date">Pelo mês da primeira parcela</option>
          <option value="reference">Por uma parcela de referência</option>
        </select>
      </label>
      <label>
        Data da compra{mode === 'reference' ? ' (opcional)' : ''}
        <input
          type="date"
          required={mode === 'date'}
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
            if (mode === 'date') suggest(event.target.value, card);
          }}
        />
      </label>
      {mode === 'reference' && (
        <label>
          Número da parcela de referência
          <input
            type="number"
            min={1}
            max={Number(count)}
            value={reference}
            required
            onChange={(event) => setReference(event.target.value)}
          />
        </label>
      )}
      <label>
        {mode === 'reference'
          ? 'Mês de pagamento da parcela de referência'
          : 'Mês de pagamento previsto da primeira parcela'}
        <input
          type="month"
          required
          value={month}
          onChange={(event) => {
            setMonth(event.target.value);
            setSuggestionNotice('');
          }}
        />
      </label>
      {suggestionNotice && <p role="status">{suggestionNotice}</p>}
      <label>
        Observações
        <textarea
          name="notes"
          maxLength={1000}
          defaultValue={purchase?.notes ?? ''}
        />
      </label>
      {message && <p role="alert">{message}</p>}
      {save.isError && (
        <p role="alert">
          Não foi possível salvar a compra. Confira os campos e os vínculos com
          cartão e categoria.
        </p>
      )}
      <button disabled={save.isPending || addCategory.isPending}>
        Salvar compra
      </button>
      <button
        type="button"
        disabled={save.isPending || addCategory.isPending}
        onClick={onClose}
      >
        Cancelar
      </button>
    </form>
  );
}
