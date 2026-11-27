type Page<T> = { data: T[]; error: null } | { data: null; error: object };

export async function readPages<T extends { id: string }>(
  read: (after: string | undefined, limit: number) => PromiseLike<Page<T>>,
) {
  const limit = 500;
  const rows: T[] = [];
  let after: string | undefined;
  while (true) {
    const result = await read(after, limit);
    if (result.error) throw result.error;
    rows.push(...result.data);
    if (result.data.length < limit) return rows;
    after = result.data.at(-1)?.id;
  }
}
