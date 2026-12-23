import { AVATAR_ART } from "@/components/avatar-art";
import { cn } from "@/lib/utils";

/** [body, background] */
const COLORS = [
  ["#8b5cf6", "#ede9fe"],
  ["#f97316", "#ffedd5"],
  ["#10b981", "#d1fae5"],
  ["#ec4899", "#fce7f3"],
  ["#0ea5e9", "#e0f2fe"],
  ["#eab308", "#fef9c3"],
  ["#ef4444", "#fee2e2"],
  ["#14b8a6", "#ccfbf1"],
];

const TOPPERS = [
  "M14 22 L12 9 L22 16 Z M34 22 L36 9 L26 16 Z", // cat ears
  "M17 18 C12 2 19 2 21 16 Z M31 18 C36 2 29 2 27 16 Z", // bunny ears
  "M20 16 L22 7 L24.5 14 L28 6 L29 16 Z", // tuft
  "M13 19 C6 16 7 9 10 8 C10 13 14 14 18 16 Z M35 19 C42 16 41 9 38 8 C38 13 34 14 30 16 Z", // horns
  "M10 22 a5 5 0 1 1 7 -7 Z M38 22 a5 5 0 1 0 -7 -7 Z", // bear ears
];

const MOUTHS = [
  "M19 34 Q24 39 29 34",
  "M20 34 Q24 41 28 34 Z",
  "M20 36 L28 36",
  "M20 35 Q22 38 24 35 Q26 38 28 35",
];

function hash(text: string) {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.codePointAt(0)!, 16777619);
  // final mix so similar names still look different
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/** The avatar someone picked, or a little creature generated from their name. */
export function PlayerAvatar({
  name,
  avatar,
  className,
}: {
  name: string;
  avatar?: string;
  className?: string;
}) {
  const art = avatar ? AVATAR_ART[avatar] : undefined;
  if (art) {
    return (
      <svg
        viewBox="0 0 48 48"
        aria-hidden
        className={cn("shrink-0 rounded-full", className)}
      >
        {art}
      </svg>
    );
  }

  // Monster ids have no artwork of their own: the id is the seed
  const h = hash(avatar ?? name.trim().toLowerCase());
  const [body, background] = COLORS[h % COLORS.length];
  const oneEyed = (h >>> 12) % 6 === 0;

  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden
      className={cn("shrink-0 rounded-full", className)}
    >
      <rect width="48" height="48" fill={background} />
      <path d={TOPPERS[(h >>> 4) % TOPPERS.length]} fill={body} />
      <path d="M8 48 V30 C8 8 40 8 40 30 V48 Z" fill={body} />
      <g
        className="avatar-eyes"
        style={{ animationDelay: `-${((h >>> 16) % 50) / 10}s` }}
      >
        {(oneEyed ? [24] : [18, 30]).map((x) => (
          <g key={x}>
            <circle cx={x} cy="26" r={oneEyed ? 6 : 4.5} fill="#fff" />
            <circle cx={x} cy="26.5" r={oneEyed ? 2.8 : 2.1} fill="#1e1b4b" />
          </g>
        ))}
      </g>
      <path
        d={MOUTHS[(h >>> 8) % MOUTHS.length]}
        fill="none"
        stroke="#1e1b4b"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
