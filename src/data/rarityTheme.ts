export interface RarityVisualTheme {
  primary: string;
  secondary: string;
  glow: string;
  textClass: string;
  borderClass: string;
  cardShadowClass: string;
}

const RARITY_THEMES: Record<number, RarityVisualTheme> = {
  6: {
    primary: '#fb923c',
    secondary: '#ea580c',
    glow: 'rgba(251, 146, 60, 0.45)',
    textClass: 'text-orange-300',
    borderClass: 'border-orange-400/80',
    cardShadowClass: 'shadow-[0_0_34px_rgba(251,146,60,0.34)]',
  },
  5: {
    primary: '#fbbf24',
    secondary: '#d97706',
    glow: 'rgba(251, 191, 36, 0.42)',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-300/80',
    cardShadowClass: 'shadow-[0_0_32px_rgba(251,191,36,0.32)]',
  },
  4: {
    primary: '#c084fc',
    secondary: '#7c3aed',
    glow: 'rgba(192, 132, 252, 0.34)',
    textClass: 'text-purple-300',
    borderClass: 'border-purple-400/70',
    cardShadowClass: 'shadow-[0_0_22px_rgba(192,132,252,0.22)]',
  },
  3: {
    primary: '#38bdf8',
    secondary: '#2563eb',
    glow: 'rgba(56, 189, 248, 0.28)',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-400/50',
    cardShadowClass: 'shadow-[0_0_16px_rgba(56,189,248,0.16)]',
  },
};

export function getRarityTheme(nativeRarityNum: number): RarityVisualTheme {
  return RARITY_THEMES[nativeRarityNum] ?? RARITY_THEMES[3];
}
