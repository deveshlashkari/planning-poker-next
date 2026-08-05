/**
 * Compute vote statistics from revealed player votes.
 * Non-numeric values (e.g. "?") are excluded from avg/median/mode
 * but included in the distribution histogram.
 */

export type VoteStats = {
  average: number | null;
  median: number | null;
  mode: string[] | null;
  distribution: { value: string; count: number }[];
  numericCount: number;
  totalVotes: number;
};

export function computeVoteStats(
  votes: (string | undefined)[],
  deckOrder: string[]
): VoteStats {
  const cast = votes.filter((v): v is string => v != null && v !== "");
  const counts = new Map<string, number>();
  for (const v of cast) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }

  const distribution = deckOrder
    .filter((v) => (counts.get(v) ?? 0) > 0)
    .map((value) => ({ value, count: counts.get(value)! }));

  // Also include any write-in values not in deck
  for (const [value, count] of counts) {
    if (!deckOrder.includes(value)) {
      distribution.push({ value, count });
    }
  }

  const numeric = cast
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);

  let average: number | null = null;
  let median: number | null = null;
  let mode: string[] | null = null;

  if (numeric.length > 0) {
    average =
      Math.round(
        (numeric.reduce((s, n) => s + n, 0) / numeric.length) * 10
      ) / 10;

    const mid = Math.floor(numeric.length / 2);
    median =
      numeric.length % 2 === 0
        ? Math.round(((numeric[mid - 1] + numeric[mid]) / 2) * 10) / 10
        : numeric[mid];

    // Mode among numeric string forms that appear in cast
    const numericCounts = new Map<string, number>();
    for (const v of cast) {
      if (Number.isFinite(Number(v))) {
        numericCounts.set(v, (numericCounts.get(v) ?? 0) + 1);
      }
    }
    let max = 0;
    for (const c of numericCounts.values()) max = Math.max(max, c);
    if (max > 0) {
      const modes = [...numericCounts.entries()]
        .filter(([, c]) => c === max)
        .map(([v]) => v);
      mode = modes;
    }
  }

  return {
    average,
    median,
    mode,
    distribution,
    numericCount: numeric.length,
    totalVotes: cast.length,
  };
}
