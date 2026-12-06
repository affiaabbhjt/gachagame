import type { GameId, GameMeta, RechargePack } from '../types/gacha';

export const GAMES: GameMeta[] = [
  {
    id: 'genshin',
    name: '原神',
    accentColor: '#38bdf8',
    secondaryColor: '#818cf8',
    nativeRarityLabel: {
      5: '5★',
      4: '4★',
      3: '3★',
    },
  },
  {
    id: 'hsr',
    name: '崩坏：星穹铁道',
    accentColor: '#c084fc',
    secondaryColor: '#f59e0b',
    nativeRarityLabel: {
      5: '5★',
      4: '4★',
      3: '3★',
    },
  },
  {
    id: 'wuwa',
    name: '鸣潮',
    accentColor: '#2dd4bf',
    secondaryColor: '#60a5fa',
    nativeRarityLabel: {
      5: '5★',
      4: '4★',
      3: '3★',
    },
  },
  {
    id: 'arknights',
    name: '明日方舟',
    accentColor: '#fb923c',
    secondaryColor: '#facc15',
    nativeRarityLabel: {
      5: '6★',
      4: '5★',
      3: '3★',
    },
  },
];

export const GAME_MAP: Record<GameId, GameMeta> = GAMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GameId, GameMeta>,
);

/**
 * 统一充值换算标准：160 = 1 抽（主流二游直充比例，零头自动累计进位）
 */
export const COST_PER_PULL = 160;

export const RECHARGE_PACKS: RechargePack[] = [
  {
    id: 'pack_6',
    rmb: 6,
    normalCurrency: 60,
    firstBonusCurrency: 120,
    normalLabel: '60 点数',
    firstLabel: '首充 120 点数',
    accent: '#60a5fa',
  },
  {
    id: 'pack_30',
    rmb: 30,
    normalCurrency: 330,
    firstBonusCurrency: 600,
    normalLabel: '300 + 30 点数',
    firstLabel: '首充 600 点数',
    accent: '#34d399',
  },
  {
    id: 'pack_98',
    rmb: 98,
    normalCurrency: 1090,
    firstBonusCurrency: 1960,
    normalLabel: '980 + 110 点数',
    firstLabel: '首充 1960 点数',
    accent: '#a78bfa',
  },
  {
    id: 'pack_198',
    rmb: 198,
    normalCurrency: 2240,
    firstBonusCurrency: 3960,
    normalLabel: '1980 + 260 点数',
    firstLabel: '首充 3960 点数',
    accent: '#c084fc',
  },
  {
    id: 'pack_328',
    rmb: 328,
    normalCurrency: 3880,
    firstBonusCurrency: 6560,
    normalLabel: '3280 + 600 点数',
    firstLabel: '首充 6560 点数',
    accent: '#fb923c',
  },
  {
    id: 'pack_648',
    rmb: 648,
    normalCurrency: 8080,
    firstBonusCurrency: 12960,
    normalLabel: '6480 + 1600 点数',
    firstLabel: '首充 12960 点数',
    accent: '#fbbf24',
  },
];
