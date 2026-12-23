import type { ReactNode } from "react";

/** Artwork for the avatars listed in lib/avatars.ts. Everything is drawn in a 48x48 box. */

const INK = "#1e1b4b";
const SHOULDERS = "M5 48 C5 39 14 36 24 36 C34 36 43 39 43 48 Z";
const HEAD = "M14 21 C14 7 34 7 34 21 V25 C34 38 14 38 14 25 Z";

const bg = (fill: string) => <rect width="48" height="48" fill={fill} />;

function Eyes({ y = 23.5, color = INK, r = 1.6 }: { y?: number; color?: string; r?: number }) {
  return (
    <g className="avatar-eyes">
      <circle cx="20" cy={y} r={r} fill={color} />
      <circle cx="28" cy={y} r={r} fill={color} />
    </g>
  );
}

function Smile({ color = INK }: { color?: string }) {
  return (
    <path d="M20.5 28.5 Q24 32 27.5 28.5" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
  );
}

const FRONT_SHORT = "M12.5 23 C10 5 38 5 35.5 23 C34.5 17 31 15.5 26 15.5 C20 16 15 16 12.5 23 Z";

const HAIR = {
  none: { back: null, front: null },
  short: { back: null, front: <path d={FRONT_SHORT} /> },
  long: {
    back: <path d="M10.5 21 C8 2 40 2 37.5 21 L39 39 C34 42 14 42 9 39 Z" />,
    front: <path d={FRONT_SHORT} />,
  },
  bob: {
    back: <path d="M10.5 20 C9 2 39 2 37.5 20 V31 C35 34 13 34 10.5 31 Z" />,
    front: <path d="M13 21 C12 6 36 6 35 21 C30 17.5 18 17.5 13 21 Z" />,
  },
  bun: { back: <circle cx="24" cy="6.5" r="5" />, front: <path d={FRONT_SHORT} /> },
  spiky: {
    back: null,
    front: (
      <path d="M12.5 22 L10.5 13 L16 13.5 L17 6.5 L22 10 L27 4.5 L29.5 9.5 L36 8 L35 13 L38 15 L35.5 22 C33 16.5 29 16 24 16 C19 16 15 17 12.5 22 Z" />
    ),
  },
  curly: {
    back: (
      <>
        {[[12, 20], [36, 20], [13, 12], [35, 12], [19, 7], [29, 7], [24, 9], [11, 27], [37, 27]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="6" />
        ))}
      </>
    ),
    front: (
      <>
        {[[16, 15], [20.5, 12.5], [25.5, 12.5], [31, 14.5]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.8" />
        ))}
      </>
    ),
  },
  beanie: {
    back: null,
    front: (
      <>
        <path d="M13 18 C12 3 36 3 35 18 Z" />
        <rect x="11.5" y="14.5" width="25" height="5.5" rx="2.75" />
        <path d="M17 15.5 V19 M22 15.5 V19 M26 15.5 V19 M31 15.5 V19" stroke="#fff" strokeOpacity=".45" strokeWidth="1.2" />
      </>
    ),
  },
  headscarf: {
    back: <path d="M10 22 C9 2 39 2 38 22 C38 33 42 39 38 44 H10 C6 39 10 33 10 22 Z" />,
    front: (
      <path
        fillRule="evenodd"
        d="M12 22 C11 4 37 4 36 22 C36 34 33 39 24 39 C15 39 12 34 12 22 Z M15.5 24 C15.5 38 32.5 38 32.5 24 C32.5 11 15.5 11 15.5 24 Z"
      />
    ),
  },
  turban: {
    back: null,
    front: (
      <>
        <path d="M11.5 20 C7 2 41 2 36.5 20 C31 14 17 14 11.5 20 Z" />
        <path d="M12.5 16 C20 13 28 9 32 6 M35.5 16 C30 14 26 12 23 9" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="1.2" />
      </>
    ),
  },
};

type PersonProps = {
  background: string;
  skin: string;
  hair: keyof typeof HAIR;
  hairColor: string;
  shirt: string;
  beard?: string;
  smile?: string;
  glasses?: string;
  headphones?: string;
};

function Person({ background, skin, hair, hairColor, shirt, beard, smile, glasses, headphones }: PersonProps) {
  return (
    <>
      {bg(background)}
      <g fill={hairColor}>{HAIR[hair].back}</g>
      <path d={SHOULDERS} fill={shirt} />
      <path d="M19.5 31 H28.5 V37 C28.5 41 19.5 41 19.5 37 Z" fill={skin} />
      <path d="M19.5 33.5 C22 35.5 26 35.5 28.5 33.5 V35.5 C26 37.5 22 37.5 19.5 35.5 Z" fill="#000" opacity=".15" />
      {hair !== "headscarf" && (
        <>
          <circle cx="14" cy="24" r="2.6" fill={skin} />
          <circle cx="34" cy="24" r="2.6" fill={skin} />
        </>
      )}
      <path d={HEAD} fill={skin} />
      {beard && (
        <path d="M14 22 C13 40 35 40 34 22 C33 27 30 26.5 24 26.5 C18 26.5 15 27 14 22 Z" fill={beard} />
      )}
      <g fill={hairColor}>{HAIR[hair].front}</g>
      <Eyes y={23} />
      <Smile color={smile} />
      {glasses && (
        <g fill="none" stroke={glasses} strokeWidth="1.3">
          <circle cx="19.7" cy="23" r="3.6" />
          <circle cx="28.3" cy="23" r="3.6" />
          <path d="M23.3 23 H24.7" />
        </g>
      )}
      {headphones && (
        <>
          <path d="M12.5 23 C11 3 37 3 35.5 23" fill="none" stroke={headphones} strokeWidth="2.6" />
          <rect x="9.5" y="19.5" width="5.5" height="9.5" rx="2.7" fill={headphones} />
          <rect x="33" y="19.5" width="5.5" height="9.5" rx="2.7" fill={headphones} />
        </>
      )}
    </>
  );
}

const PALE = "#f8d5b8";
const TAN = "#e5ae82";
const BROWN = "#b8784a";
const DEEP = "#7a4a2b";

export const AVATAR_ART: Record<string, ReactNode> = {
  "person-1": <Person background="#fde68a" skin={DEEP} hair="curly" hairColor="#2b1a14" shirt="#8564dc" glasses="#fff" />,
  "person-2": <Person background="#bfdbfe" skin={PALE} hair="long" hairColor="#eab95c" shirt="#1e3a8a" />,
  "person-3": <Person background="#fecdd3" skin={BROWN} hair="none" hairColor="#000" shirt="#0f766e" beard="#33211a" smile="#fff" />,
  "person-4": <Person background="#fef3c7" skin={TAN} hair="headscarf" hairColor="#0d9488" shirt="#115e59" />,
  "person-5": <Person background="#ddd6fe" skin={PALE} hair="bob" hairColor="#f472b6" shirt="#312e81" />,
  "person-6": <Person background="#cffafe" skin={BROWN} hair="turban" hairColor="#ea580c" shirt="#1e40af" beard="#1f1613" smile="#fff" />,
  "person-7": <Person background="#fed7aa" skin={TAN} hair="spiky" hairColor="#1f2937" shirt="#dc2626" />,
  "person-8": <Person background="#d9f99d" skin={PALE} hair="bun" hairColor="#9a3412" shirt="#f59e0b" glasses="#1f2937" />,
  "person-9": <Person background="#e9d5ff" skin={DEEP} hair="beanie" hairColor="#e11d48" shirt="#475569" />,
  "person-10": <Person background="#fbcfe8" skin={TAN} hair="long" hairColor="#2a1c1a" shirt="#7c3aed" />,
  "person-11": <Person background="#a7f3d0" skin={BROWN} hair="short" hairColor="#1c1412" shirt="#f8fafc" headphones="#6f49d0" />,
  "person-12": <Person background="#c7d2fe" skin={PALE} hair="short" hairColor="#cbd5e1" shirt="#334155" beard="#e2e8f0" />,

  "web-hero": (
    <>
      {bg("#fde68a")}
      <path d={SHOULDERS} fill="#4c1d95" />
      <path d="M16 37 L24 45 L32 37" fill="none" stroke="#fbbf24" strokeWidth="1.6" />
      <path d="M12 21 C12 3 36 3 36 21 C36 31 31 39 24 39 C17 39 12 31 12 21 Z" fill="#7c3aed" />
      <g fill="none" stroke="#2e1065" strokeWidth=".9">
        <path d="M24 25 V7.5 M24 25 V39 M24 25 L15 10.5 M24 25 L33 10.5 M24 25 L12 19 M24 25 L36 19 M24 25 L14.5 32 M24 25 L33.5 32" />
        <path d="M19 17 Q24 19.5 29 17 M16 12.5 Q24 16 32 12.5 M20.5 30.5 Q24 28.5 27.5 30.5 M18 35 Q24 31.5 30 35" />
      </g>
      <g className="avatar-eyes" fill="#fff" stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M22.3 26 C16 27 14 22 14 18.5 C18 18.5 22 21 22.3 26 Z" />
        <path d="M25.7 26 C32 27 34 22 34 18.5 C30 18.5 26 21 25.7 26 Z" />
      </g>
    </>
  ),
  "iron-villain": (
    <>
      {bg("#fecaca")}
      <path d="M4 48 C4 38 8 36 9 24 C9 0 39 0 39 24 C40 36 44 38 44 48 Z" fill="#881337" />
      <path d="M12.5 24 C12.5 6 35.5 6 35.5 24 C35.5 33 32 41 24 41 C16 41 12.5 33 12.5 24 Z" fill="#4c0519" />
      <path d="M15 21 C15 9 33 9 33 21 V29 L29 38 H19 L15 29 Z" fill="#94a3b8" />
      <path d="M24 12 L33 18 V29 L29 38 H24 Z" fill="#64748b" />
      <path d="M22.8 21 H25.2 L26.4 28 H21.6 Z" fill="#cbd5e1" />
      <g className="avatar-eyes">
        <path d="M16.5 19.5 L22 21.5 V24.5 H17.5 Z M31.5 19.5 L26 21.5 V24.5 H30.5 Z" fill="#1e293b" />
        <circle cx="20" cy="22.8" r="1.1" fill="#fbbf24" />
        <circle cx="28" cy="22.8" r="1.1" fill="#fbbf24" />
      </g>
      <path d="M20 31 H28 M20.5 33.3 H27.5 M21 35.6 H27" stroke="#1e293b" strokeWidth="1.3" strokeLinecap="round" />
      <g fill="#e2e8f0">
        <circle cx="17" cy="28.5" r=".9" />
        <circle cx="31" cy="28.5" r=".9" />
        <circle cx="24" cy="14.5" r=".9" />
      </g>
      <path d="M12 41 L24 47 L36 41" fill="none" stroke="#fbbf24" strokeWidth="2" />
    </>
  ),
  "caped-hero": (
    <>
      {bg("#bae6fd")}
      <path d="M3 48 C2 36 12 32 24 35 C36 32 46 36 45 48 Z" fill="#fb7185" />
      <path d="M9 48 C9 40 15 37 24 37 C33 37 39 40 39 48 Z" fill="#0f766e" />
      <path d="M24 39.5 L25.4 42.4 L28.6 42.8 L26.3 45 L26.9 48 H21.1 L21.7 45 L19.4 42.8 L22.6 42.4 Z" fill="#fbbf24" />
      <rect x="19.5" y="30" width="9" height="8.5" rx="4" fill={TAN} />
      <path d={HEAD} fill={TAN} />
      <path d="M12.5 21 C10 9 17 5 24 6.5 C30 2 38 8 35.5 21 C34 16 31 14 27 14.5 C21 17 15 14.5 12.5 21 Z" fill="#7c2d12" />
      <path d="M13.5 20.5 C18 18.5 22 20 24 21.5 C26 20 30 18.5 34.5 20.5 C34.5 26 31 28 28 27 C26 26.5 25 25 24 25 C23 25 22 26.5 20 27 C17 28 13.5 26 13.5 20.5 Z" fill="#0f766e" />
      <Eyes y={23.3} color="#fff" r={1.9} />
      <path d="M20.5 30.5 Q25 33 28 29.5" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  "night-cat": (
    <>
      {bg("#c7d2fe")}
      <circle cx="37" cy="11" r="6" fill="#fef9c3" />
      <path d="M3 48 C5 37 14 35 24 36 C34 35 43 37 45 48 Z" fill="#1e1b4b" />
      <path d="M17 26 H31 V29 C31 38 17 38 17 29 Z" fill={PALE} />
      <path d="M11.5 27 C11 20 11 12 11.5 4 L19 10 C22 9 26 9 29 10 L36.5 4 C37 12 37 20 36.5 27 C36 31 34 34 32 36 C32 30 30 27 27 27 L24 30 L21 27 C18 27 16 30 16 36 C14 34 12 31 11.5 27 Z" fill="#312e81" />
      <path d="M13.5 8.5 L17 11.5 L13.8 14 Z M34.5 8.5 L31 11.5 L34.2 14 Z" fill="#a78bfa" />
      <g className="avatar-eyes" fill="#fde047">
        <path d="M16 19.5 L22 22 C20.5 24.5 17 24 16 19.5 Z M32 19.5 L26 22 C27.5 24.5 31 24 32 19.5 Z" />
      </g>
      <path d="M21 33 Q24.5 34 27 32.3" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  robot: (
    <>
      {bg("#ffedd5")}
      <path d={SHOULDERS} fill="#475569" />
      <rect x="20.5" y="33" width="7" height="6" fill="#94a3b8" />
      <path d="M24 11 V5" stroke="#475569" strokeWidth="2" />
      <circle cx="24" cy="4.5" r="2.6" fill="#fb7185" />
      <rect x="8.5" y="19" width="5" height="9" rx="2" fill="#475569" />
      <rect x="34.5" y="19" width="5" height="9" rx="2" fill="#475569" />
      <rect x="11.5" y="10" width="25" height="25" rx="6" fill="#cbd5e1" />
      <rect x="14.5" y="15.5" width="19" height="10" rx="5" fill="#1e293b" />
      <Eyes y={20.5} color="#2dd4bf" r={2.4} />
      <rect x="18" y="28.5" width="12" height="3.6" rx="1.8" fill="#475569" />
      <path d="M21 28.5 V32 M24 28.5 V32 M27 28.5 V32" stroke="#cbd5e1" />
      <circle cx="24" cy="43" r="2.2" fill="#fbbf24" />
    </>
  ),
  ninja: (
    <>
      {bg("#fecdd3")}
      <path d="M34 15 L45 9 L42 15 L46 20 L34 18 Z" fill="#e11d48" />
      <path d={SHOULDERS} fill="#111827" />
      <path d="M15 37 L25 48 M33 37 L23 48" stroke="#374151" strokeWidth="2" />
      <path d="M12 21 C12 3 36 3 36 21 V26 C36 41 12 41 12 26 Z" fill="#1f2937" />
      <rect x="14" y="19.5" width="20" height="8" rx="4" fill={TAN} />
      <path d="M12.2 14 C19 12 29 12 35.8 14 V18.5 C29 16.5 19 16.5 12.2 18.5 Z" fill="#e11d48" />
      <Eyes y={23.7} r={1.8} />
      <path d="M17 20.5 L22 22 M31 20.5 L26 22" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  wizard: (
    <>
      {bg("#ddd6fe")}
      <path d={SHOULDERS} fill="#4338ca" />
      <path d={HEAD} fill={PALE} />
      <path d="M14 24 C12 38 18 44 24 47 C30 44 36 38 34 24 C32 28 28 27 24 27 C20 27 16 28 14 24 Z" fill="#f1f5f9" />
      <path d="M18 27.5 C20 25.5 23 26 24 27.5 C25 26 28 25.5 30 27.5 C28 29.5 25.5 29.5 24 28.5 C22.5 29.5 20 29.5 18 27.5 Z" fill="#cbd5e1" />
      <Eyes y={22} />
      <path d="M12 17 C17 12 19 5 29 1 C27 6 32 10 36 17 Z" fill="#4338ca" />
      <ellipse cx="24" cy="17" rx="17" ry="3.2" fill="#3730a3" />
      <path d="M14 14.5 C20 16.5 28 16.5 34 14.5 L35 16.5 C28 18.5 20 18.5 13 16.5 Z" fill="#fbbf24" />
      <circle cx="24" cy="10" r="1.3" fill="#fde047" />
      <circle cx="28.5" cy="12" r=".9" fill="#fde047" />
    </>
  ),
  astronaut: (
    <>
      {bg("#1e1b4b")}
      <g fill="#fde68a">
        <circle cx="6" cy="10" r="1" />
        <circle cx="42" cy="7" r="1.3" />
        <circle cx="43" cy="24" r=".9" />
        <circle cx="4" cy="27" r=".9" />
      </g>
      <path d={SHOULDERS} fill="#e2e8f0" />
      <rect x="18" y="41" width="12" height="5" rx="1.5" fill="#fb7185" />
      <circle cx="24" cy="22" r="16" fill="#f8fafc" />
      <circle cx="24" cy="22" r="16" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="12" y="11.5" width="24" height="21" rx="10" fill="#312e81" />
      <path d="M16 23 C16 13 32 13 32 23 C32 34 16 34 16 23 Z" fill={BROWN} />
      <Eyes y={22} />
      <path d="M21 26 Q24 29 27 26" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M15 19 C15.5 15.5 18 13.5 21 13.2" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  pirate: (
    <>
      {bg("#99f6e4")}
      <path d={SHOULDERS} fill="#f8fafc" />
      <path d="M8 41 H40 M6 45 H42" stroke="#e11d48" strokeWidth="2" />
      <rect x="19.5" y="30" width="9" height="8" rx="4" fill={TAN} />
      <path d={HEAD} fill={TAN} />
      <path d="M14 23 C13 39 35 39 34 23 C32 27 29 26.5 24 26.5 C19 26.5 16 27 14 23 Z" fill="#7c2d12" />
      <path d="M13 17 L35 23" stroke={INK} strokeWidth="1.4" />
      <circle cx="20" cy="22" r="1.7" fill={INK} />
      <ellipse cx="28.5" cy="22" rx="3.6" ry="3.2" fill={INK} />
      <Smile color="#fff" />
      <path d="M6 17 C10 15 12 5 24 4 C36 5 38 15 42 17 C36 20 30 15.5 24 15.5 C18 15.5 12 20 6 17 Z" fill="#1e293b" />
      <circle cx="24" cy="9.5" r="2.5" fill="#f8fafc" />
      <path d="M20 13.5 L28 11 M20 11 L28 13.5" stroke="#f8fafc" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="13.5" cy="28" r="1.7" fill="none" stroke="#fbbf24" strokeWidth="1.2" />
    </>
  ),
  vampire: (
    <>
      {bg("#fca5a5")}
      <path d="M4 48 L8 29 L20 39 H28 L40 29 L44 48 Z" fill="#7f1d1d" />
      <path d="M13 48 L18 37 H30 L35 48 Z" fill="#111827" />
      <path d="M20 38 L24 42 L28 38 V46 L24 42 L20 46 Z" fill="#ef4444" />
      <path d="M13 24 L9.5 19 L15 20 Z M35 24 L38.5 19 L33 20 Z" fill="#e9d5ff" />
      <path d={HEAD} fill="#ede9fe" />
      <path d="M13 23 C10 5 38 5 35 23 C34 17 31 14.5 28 14 L24 19 L20 14 C17 14.5 14 17 13 23 Z" fill="#111827" />
      <Eyes y={23} color="#b91c1c" />
      <path d="M17.5 20 L21.5 21 M30.5 20 L26.5 21" stroke="#111827" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M19.5 28.5 Q24 32 28.5 28.5" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M21 29.6 L21.8 32.4 L22.8 30.2 Z M27 29.6 L26.2 32.4 L25.2 30.2 Z" fill="#fff" stroke={INK} strokeWidth=".4" />
    </>
  ),
  alien: (
    <>
      {bg("#312e81")}
      <path d="M17 13 L12 5 M31 13 L36 5" stroke="#84cc16" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="5" r="2.4" fill="#fde047" />
      <circle cx="36" cy="5" r="2.4" fill="#fde047" />
      <path d="M10 48 C10 41 17 38.5 24 38.5 C31 38.5 38 41 38 48 Z" fill="#e2e8f0" />
      <rect x="21" y="34" width="6" height="7" rx="3" fill="#65a30d" />
      <path d="M8.5 20 C8.5 4 39.5 4 39.5 20 C39.5 29 30 38 24 38 C18 38 8.5 29 8.5 20 Z" fill="#a3e635" />
      <g className="avatar-eyes">
        <ellipse cx="17" cy="22" rx="5.5" ry="3.8" transform="rotate(28 17 22)" fill={INK} />
        <ellipse cx="31" cy="22" rx="5.5" ry="3.8" transform="rotate(-28 31 22)" fill={INK} />
        <circle cx="15.5" cy="20.3" r="1.2" fill="#fff" />
        <circle cx="29.5" cy="20.8" r="1.2" fill="#fff" />
      </g>
      <path d="M21.5 32 Q24 34 26.5 32" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  zombie: (
    <>
      {bg("#e9d5ff")}
      <path d={SHOULDERS} fill="#78716c" />
      <path d="M17 37 L20 43 L23 38.5 L26 44 L30 37 Z" fill="#86a86b" />
      <rect x="19.5" y="30" width="9" height="8" rx="4" fill="#6f8f57" />
      <circle cx="14" cy="24" r="2.6" fill="#86a86b" />
      <circle cx="34" cy="24" r="2.6" fill="#86a86b" />
      <path d={HEAD} fill="#9dc183" />
      <path d="M13 20 C11 7 20 7 25 7.5 C33 7 37 11 35 20 L32 15 L29.5 18 L27 14.5 L24 17.5 L20 14 L17.5 18 Z" fill="#3f3f46" />
      <circle cx="19.5" cy="23" r="3.6" fill="#fff" />
      <circle cx="28.5" cy="23.5" r="2.6" fill="#fff" />
      <circle cx="20" cy="23.5" r="1.3" fill={INK} />
      <circle cx="28.3" cy="23.8" r="1.1" fill={INK} />
      <path d="M19 31 L21 29.5 L23 31 L25 29.5 L27 31 L29 29.5" fill="none" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M29 16.5 L33 20 M30 19.3 L32 17" stroke="#7f1d1d" strokeWidth="1.1" strokeLinecap="round" />
    </>
  ),
};
