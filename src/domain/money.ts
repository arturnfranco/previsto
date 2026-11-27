export const MAX_COMMITMENT_CENTS = 99_999_999;

export function parseCents(text: string) {
  const input = text.trim();
  const grouped = /^(\d{1,3}\.\d{3})(?:,(\d{1,2}))?$/.exec(input);
  if (grouped)
    return (
      Number(grouped[1]?.replace('.', '')) * 100 +
      Number((grouped[2] ?? '').padEnd(2, '0'))
    );
  const match = /^(\d{1,6})(?:[,.](\d{1,2}))?$/.exec(input);
  if (!match) return undefined;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

export const money = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    cents / 100,
  );
