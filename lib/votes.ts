import type { Player, Session } from "@/app/api/sessions/store";

export function isSpectator(player: Pick<Player, "role">) {
  return (player.role ?? "voter") === "spectator";
}

export function hasVoted(player: Player) {
  return Boolean(player.hasVoted) || player.vote != null;
}

/** Summary of a revealed round. */
export function getVoteStats(session: {
  deck: Session["deck"];
  players: Pick<Player, "role" | "vote">[];
}) {
  const votes = session.players
    .filter((p) => !isSpectator(p))
    .flatMap((p) => (p.vote != null ? [p.vote] : []));

  const counts = session.deck
    .map((value) => ({ value, count: votes.filter((v) => v === value).length }))
    .filter((c) => c.count > 0);

  const numeric = votes.map(Number).filter(Number.isFinite);
  const highest = Math.max(0, ...counts.map((c) => c.count));

  return {
    total: votes.length,
    counts,
    average: numeric.length
      ? numeric.reduce((sum, n) => sum + n, 0) / numeric.length
      : null,
    /** Most common value(s); empty when every vote is different */
    top: highest > 1 ? counts.filter((c) => c.count === highest).map((c) => c.value) : [],
    /** Share of voters behind the most common value, 0–1 */
    agreement: votes.length ? highest / votes.length : 0,
    consensus: votes.length > 1 && counts.length === 1,
  };
}
