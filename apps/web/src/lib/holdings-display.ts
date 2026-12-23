interface NamedHolding {
  name: string;
}

/** Combines holdings that share a key, for example one fund held in two tax accounts. */
export function mergeHoldings<T extends NamedHolding>(
  holdings: readonly T[],
  keyOf: (holding: T) => string,
  merge: (left: T, right: T) => T,
): T[] {
  const merged = new Map<string, T>();
  for (const holding of holdings) {
    const key = keyOf(holding);
    const existing = merged.get(key);
    merged.set(key, existing ? merge(existing, holding) : holding);
  }
  return [...merged.values()];
}

/** "1 of 2" for each holding whose name is not unique in the list, otherwise null. */
export function positionLabels(holdings: readonly NamedHolding[]): (string | null)[] {
  const totals = new Map<string, number>();
  for (const { name } of holdings) totals.set(name, (totals.get(name) ?? 0) + 1);
  const used = new Map<string, number>();
  return holdings.map(({ name }) => {
    const total = totals.get(name) ?? 1;
    if (total === 1) return null;
    const position = (used.get(name) ?? 0) + 1;
    used.set(name, position);
    return `${position} of ${total}`;
  });
}
