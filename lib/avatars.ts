/** Seeds chosen so the monsters differ in colour and shape */
const MONSTER_SEEDS = [7, 24, 8, 26, 15, 20, 3, 9, 159, 22, 37];

/** Avatars people can pick when joining. The artwork is in components/avatar-art.tsx. */
export const AVATAR_GROUPS = [
  {
    title: "Characters",
    avatars: [
      { id: "web-hero", label: "Web hero" },
      { id: "iron-villain", label: "Iron-masked villain" },
      { id: "caped-hero", label: "Caped hero" },
      { id: "night-cat", label: "Night prowler" },
      { id: "robot", label: "Robot" },
      { id: "ninja", label: "Ninja" },
      { id: "wizard", label: "Wizard" },
      { id: "astronaut", label: "Astronaut" },
      { id: "pirate", label: "Pirate" },
      { id: "vampire", label: "Vampire" },
      { id: "alien", label: "Alien" },
      { id: "zombie", label: "Zombie" },
    ],
  },
  {
    title: "People",
    avatars: [
      { id: "person-1", label: "Curly hair and glasses" },
      { id: "person-2", label: "Long blond hair" },
      { id: "person-3", label: "Beard, no hair" },
      { id: "person-4", label: "Headscarf" },
      { id: "person-5", label: "Pink bob" },
      { id: "person-6", label: "Turban and beard" },
      { id: "person-7", label: "Spiky hair" },
      { id: "person-8", label: "Bun and glasses" },
      { id: "person-9", label: "Beanie" },
      { id: "person-10", label: "Long dark hair" },
      { id: "person-11", label: "Short hair and headphones" },
      { id: "person-12", label: "Grey hair and beard" },
    ],
  },
  {
    title: "Monsters",
    avatars: MONSTER_SEEDS.map((seed, i) => ({
      id: `monster-${seed}`,
      label: `Monster ${i + 1}`,
    })),
  },
];

const IDS = new Set(AVATAR_GROUPS.flatMap((group) => group.avatars.map((a) => a.id)));

export function isAvatarId(value: unknown): value is string {
  return typeof value === "string" && IDS.has(value);
}
