// A long table's rows reach its client view as props, so in the page's payload, where each
// row object repeats every column name with escaped quotes. Packed, the names ship once.

export type PackedRows<T extends object> = { cols: (keyof T)[]; rows: T[keyof T][][] };

/** Every row must have the first row's keys. */
export function packRows<T extends object>(rows: T[]): PackedRows<T> {
  const cols = Object.keys(rows[0] ?? {}) as (keyof T)[];
  return { cols, rows: rows.map((r) => cols.map((c) => r[c])) };
}

export function unpackRows<T extends object>({ cols, rows }: PackedRows<T>): T[] {
  return rows.map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i]])) as T);
}
