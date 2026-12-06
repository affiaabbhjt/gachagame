export type GameId = 'genshin' | 'hsr' | 'wuwa' | 'arknights';

export type UnifiedRarity = 3 | 4 | 5;

export type RulePresetId = 'hoyoverse' | 'arknights' | 'wuwa' | 'lucky';

export type ItemCategory = 'character' | 'weapon' | 'lightcone';

export interface GameMeta {
  id: GameId;
  name: string;
  accentColor: string;
  secondaryColor: string;
  nativeRarityLabel: Record<UnifiedRarity, string>;
}

export interface CharacterItem {
  id: string;
  gameId: GameId;
  name: string;
  /** 官方称号（仅官方有称号设定的游戏填写，否则为空） */
  title: string;
  itemType?: ItemCategory;
  /** 后端统一概率计算用的 3 档稀有度：5=高星档，4=中星档，3=基础档 */
  rarity: UnifiedRarity;
  /** 角色/物品在原游戏中的实际稀有度数字（如明日方舟 6/5/4/3，其它 5/4/3） */
  nativeRarityNum: number;
  nativeRarity: string;
  elementOrClass: string;
  /** 官方真实台词（无官方原话时为空字符串，不杜撰） */
  quote: string;
  isLimited?: boolean;
  /** 本地静态路径（如 /assets/characters/genshin/furina.webp）或外链 URL */
  image: string;
  /** 可选外部图源（供 sync-assets.mjs 或外链模式使用） */
  remoteImage?: string;
  /** 角色主舞台视觉缩放微调（可选，如构图较宽的角色） */
  artScale?: number;
  /** 主题配色，用于背景光晕与降级卡面 */
  themeColors: [string, string];
  /** 简短纹章代号 */
  emblem: string;
}

export interface BannerConfig {
  id: string;
  gameId: GameId;
  name: string;
  version: string;
  subtitle: string;
  featured5Ids: string[];
  featured4Ids: string[];
  accentColors: [string, string];
  tag: string;
  /** 是否为当前正在进行的卡池（抽屉中置顶默认展示） */
  isCurrent?: boolean;
  /** 往期分组标签（如 7.x / 5.x / 2026） */
  era?: string;
  /** 首发开始日期 YYYY-MM-DD */
  startTime?: string;
}

/** 左侧二级菜单中的单个可选子池节点 */
export interface PoolOption {
  /** 子池唯一 ID：具体版本池为 banner.id，全池为 `${gameId}:all` */
  id: string;
  gameId: GameId;
  name: string;
  subLabel: string;
  kind: 'banner' | 'all';
  banner?: BannerConfig;
}

export interface RulePreset {
  id: RulePresetId;
  name: string;
  description: string;
  base5Rate: number;
  softPityStart: number;
  softPityStep: number;
  hardPity5: number;
  base4Rate: number;
  hardPity4: number;
  featured5WinRate: number;
  has5050Guarantee: boolean;
  featured4WinRate: number;
  fakePurpleChance: number;
}

export interface PityState {
  pity5: number;
  pity4: number;
  guaranteed5: boolean;
  guaranteed4: boolean;
}

export interface ActivePoolContext {
  selectedPoolIds: string[];
  selectedGameIds: GameId[];
  poolTitle: string;
  poolSubtitle: string;
  /** 用于保底水位分组隔离的键，如 genshin:featured / genshin:all / custom:mixed */
  pityGroupKey: string;
  /** 仅单选一个版本 UP 池时用于 50/50 大小保底 */
  featured5Ids: string[];
  featured4Ids: string[];
  /** 所有已选版本池中的当期 UP 角色（用于首页展示与名单标注） */
  displayFeatured5Ids: string[];
  displayFeatured4Ids: string[];
  pool5: CharacterItem[];
  pool4: CharacterItem[];
  pool3: CharacterItem[];
  accentColors: [string, string];
}

export interface PullResultItem {
  uid: string;
  character: CharacterItem;
  isNew: boolean;
  isFeatured: boolean;
  isLost5050: boolean;
  pityUsed5: number;
  timestamp: number;
}

export interface PullBatchResult {
  items: PullResultItem[];
  maxRarity: UnifiedRarity;
  /** 是否触发「紫变金」反转演出彩蛋 */
  isFakePurpleToGold: boolean;
  poolTitle: string;
  rulePresetId: RulePresetId;
  timestamp: number;
}

export interface HistoryEntry {
  uid: string;
  characterId: string;
  characterName: string;
  gameId: GameId;
  rarity: UnifiedRarity;
  nativeRarity: string;
  poolTitle: string;
  rulePresetId: RulePresetId;
  pityUsed5: number;
  isFeatured: boolean;
  isLost5050: boolean;
  timestamp: number;
}

export interface RechargePack {
  id: string;
  rmb: number;
  normalCurrency: number;
  firstBonusCurrency: number;
  normalLabel: string;
  firstLabel: string;
  accent: string;
}

export interface GachaSaveData {
  version: number;
  tickets: number;
  ticketFraction: number;
  totalSpentRmb: number;
  claimedFirstBonusPackIds: string[];
  pityMap: Record<string, PityState>;
  ownedCounts: Record<string, number>;
  history: HistoryEntry[];
  muted: boolean;
  rulePresetId: RulePresetId;
}
