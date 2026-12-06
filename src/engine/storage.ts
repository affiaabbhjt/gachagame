import type { GachaSaveData, GameId, HistoryEntry } from '../types/gacha';

const STORAGE_KEY = 'astral_gacha_save_v1';
const MAX_HISTORY_ITEMS = 1200;

export function createDefaultSaveData(): GachaSaveData {
  return {
    version: 1,
    tickets: 100,
    ticketFraction: 0,
    totalSpentRmb: 0,
    claimedFirstBonusPackIds: [],
    pityMap: {},
    ownedCounts: {},
    history: [],
    muted: false,
    rulePresetId: 'hoyoverse',
  };
}

export function loadSaveData(): GachaSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<GachaSaveData>;
    return {
      ...createDefaultSaveData(),
      ...parsed,
      pityMap: parsed.pityMap ?? {},
      ownedCounts: parsed.ownedCounts ?? {},
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, MAX_HISTORY_ITEMS) : [],
      claimedFirstBonusPackIds: Array.isArray(parsed.claimedFirstBonusPackIds)
        ? parsed.claimedFirstBonusPackIds
        : [],
    };
  } catch {
    return createDefaultSaveData();
  }
}

export function persistSaveData(save: GachaSaveData): void {
  try {
    const trimmed: GachaSaveData = {
      ...save,
      history: save.history.slice(0, MAX_HISTORY_ITEMS),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

export function clearSaveData(): GachaSaveData {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return createDefaultSaveData();
}

export interface CareerStats {
  totalPulls: number;
  fiveStarCount: number;
  fourStarCount: number;
  avgFiveStarPity: number;
  winRatePercent: number | null;
  fiveStarByGame: Record<GameId, number>;
  recentFiveStars: HistoryEntry[];
}

export function computeCareerStats(history: HistoryEntry[]): CareerStats {
  const totalPulls = history.length;
  const fiveStars = history.filter((h) => h.rarity === 5);
  const fourStarCount = history.filter((h) => h.rarity === 4).length;
  const fiveStarCount = fiveStars.length;

  const avgFiveStarPity =
    fiveStarCount > 0
      ? Math.round((fiveStars.reduce((sum, h) => sum + h.pityUsed5, 0) / fiveStarCount) * 10) / 10
      : 0;

  const featuredChecks = fiveStars.filter((h) => h.isFeatured || h.isLost5050);
  const featuredWins = featuredChecks.filter((h) => h.isFeatured).length;
  const winRatePercent =
    featuredChecks.length > 0 ? Math.round((featuredWins / featuredChecks.length) * 100) : null;

  const fiveStarByGame: Record<GameId, number> = {
    genshin: 0,
    hsr: 0,
    wuwa: 0,
    arknights: 0,
  };
  for (const entry of fiveStars) {
    fiveStarByGame[entry.gameId] = (fiveStarByGame[entry.gameId] ?? 0) + 1;
  }

  return {
    totalPulls,
    fiveStarCount,
    fourStarCount,
    avgFiveStarPity,
    winRatePercent,
    fiveStarByGame,
    recentFiveStars: fiveStars.slice(0, 8),
  };
}
