import rawBanners from '../data/banners.json';
import rawArknights from '../data/characters-arknights.json';
import rawGenshin from '../data/characters-genshin.json';
import rawHsr from '../data/characters-hsr.json';
import rawWuwa from '../data/characters-wuwa.json';
import { GAME_MAP, GAMES } from '../data/games';
import { RULE_PRESET_MAP } from '../data/rules';
import type {
  ActivePoolContext,
  BannerConfig,
  CharacterItem,
  GameId,
  PityState,
  PoolOption,
  PullBatchResult,
  PullResultItem,
  RulePreset,
  RulePresetId,
  UnifiedRarity,
} from '../types/gacha';

export const ALL_CHARACTERS: CharacterItem[] = [
  ...(rawGenshin as CharacterItem[]),
  ...(rawHsr as CharacterItem[]),
  ...(rawWuwa as CharacterItem[]),
  ...(rawArknights as CharacterItem[]),
];
export const ALL_BANNERS = rawBanners as BannerConfig[];

export const CHARACTER_MAP: Record<string, CharacterItem> = ALL_CHARACTERS.reduce(
  (acc, ch) => {
    acc[ch.id] = ch;
    return acc;
  },
  {} as Record<string, CharacterItem>,
);

export function getBannersByGame(gameId: GameId): BannerConfig[] {
  return ALL_BANNERS.filter((b) => b.gameId === gameId);
}

/**
 * 每个游戏的二级菜单选项：「全池」默认排在最上方，其后为各版本小池子
 */
export function getPoolOptionsByGame(gameId: GameId): PoolOption[] {
  const banners = getBannersByGame(gameId).map<PoolOption>((banner) => ({
    id: banner.id,
    gameId,
    name: banner.name,
    subLabel: banner.version,
    kind: 'banner',
    banner,
  }));

  return [
    {
      id: `${gameId}:all`,
      gameId,
      name: '全池',
      subLabel: '包含该游戏全部卡池',
      kind: 'all',
    },
    ...banners,
  ];
}

export const ALL_POOL_OPTIONS: PoolOption[] = GAMES.flatMap((g) => getPoolOptionsByGame(g.id));
export const ALL_POOL_OPTION_IDS: string[] = ALL_POOL_OPTIONS.map((o) => o.id);

export const POOL_OPTION_MAP: Record<string, PoolOption> = ALL_POOL_OPTIONS.reduce(
  (acc, opt) => {
    acc[opt.id] = opt;
    return acc;
  },
  {} as Record<string, PoolOption>,
);

/** 默认初始勾选：4 款游戏各自最新的当期 UP 池 */
export function getDefaultSelectedPoolIds(): string[] {
  return GAMES.flatMap((g) => {
    const banners = getBannersByGame(g.id);
    const currents = banners.filter((b) => b.isCurrent);
    if (currents.length > 0) return currents.map((b) => b.id);
    return banners[0] ? [banners[0].id] : [];
  });
}

export function getDefaultPityState(): PityState {
  return {
    pity5: 0,
    pity4: 0,
    guaranteed5: false,
    guaranteed4: false,
  };
}

export function makePityStorageKey(rulePresetId: RulePresetId, pityGroupKey: string): string {
  return `${rulePresetId}::${pityGroupKey}`;
}

function getItemsForSingleOption(option: PoolOption): {
  pool5: CharacterItem[];
  pool4: CharacterItem[];
  pool3: CharacterItem[];
} {
  const gameItems = ALL_CHARACTERS.filter((c) => c.gameId === option.gameId);

  if (option.kind === 'banner' && option.banner) {
    const featured5Set = new Set(option.banner.featured5Ids);
    const featured5Chars = gameItems.filter((c) => featured5Set.has(c.id));
    const standard5 = gameItems.filter((c) => c.rarity === 5 && !c.isLimited && !featured5Set.has(c.id));
    const fallbackOther5 = gameItems.filter((c) => c.rarity === 5 && !featured5Set.has(c.id));

    return {
      pool5: [...featured5Chars, ...(standard5.length > 0 ? standard5 : fallbackOther5)],
      pool4: gameItems.filter((c) => c.rarity === 4),
      pool3: gameItems.filter((c) => c.rarity === 3),
    };
  }

  return {
    pool5: gameItems.filter((c) => c.rarity === 5),
    pool4: gameItems.filter((c) => c.rarity === 4),
    pool3: gameItems.filter((c) => c.rarity === 3),
  };
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

function dedupeStrings(items: string[]): string[] {
  return Array.from(new Set(items));
}

export function buildActivePoolFromSelection(selectedPoolIds: string[]): ActivePoolContext | null {
  const validOptions = selectedPoolIds
    .map((id) => POOL_OPTION_MAP[id])
    .filter((opt): opt is PoolOption => Boolean(opt));

  if (validOptions.length === 0) {
    return null;
  }

  // 汇总所有已选版本池的当期 UP 角色（用于首页展示与名单标识）
  const displayFeatured5Ids = dedupeStrings(
    validOptions.flatMap((opt) => (opt.banner ? opt.banner.featured5Ids : [])),
  );
  const displayFeatured4Ids = dedupeStrings(
    validOptions.flatMap((opt) => (opt.banner ? opt.banner.featured4Ids : [])),
  );

  // 恰好只选了 1 个版本 UP 池：完整保留 50/50 大小保底
  if (validOptions.length === 1 && validOptions[0].kind === 'banner' && validOptions[0].banner) {
    const opt = validOptions[0];
    const banner = opt.banner!;
    const game = GAME_MAP[opt.gameId];
    const { pool5, pool4, pool3 } = getItemsForSingleOption(opt);

    return {
      selectedPoolIds: [opt.id],
      selectedGameIds: [opt.gameId],
      poolTitle: banner.name,
      poolSubtitle: `${game.name} · ${banner.version}`,
      pityGroupKey: `${opt.gameId}:featured`,
      featured5Ids: banner.featured5Ids,
      featured4Ids: banner.featured4Ids,
      displayFeatured5Ids: banner.featured5Ids,
      displayFeatured4Ids: banner.featured4Ids,
      pool5,
      pool4,
      pool3,
      accentColors: banner.accentColors,
    };
  }

  // 多个池子或含全池 → 自动去重合并
  const pool5List: CharacterItem[] = [];
  const pool4List: CharacterItem[] = [];
  const pool3List: CharacterItem[] = [];
  const gameIdSet = new Set<GameId>();

  for (const opt of validOptions) {
    gameIdSet.add(opt.gameId);
    const items = getItemsForSingleOption(opt);
    pool5List.push(...items.pool5);
    pool4List.push(...items.pool4);
    pool3List.push(...items.pool3);
  }

  const selectedGameIds = GAMES.map((g) => g.id).filter((id) => gameIdSet.has(id));
  const pool5 = dedupeById(pool5List);
  const pool4 = dedupeById(pool4List);
  const pool3 = dedupeById(pool3List);

  const primaryGame = GAME_MAP[selectedGameIds[0]];
  const secondaryGame = GAME_MAP[selectedGameIds[selectedGameIds.length - 1]];

  const isSingleGameFull =
    selectedGameIds.length === 1 && validOptions.some((o) => o.id === `${selectedGameIds[0]}:all`);

  const poolTitle =
    validOptions.length === ALL_POOL_OPTIONS.length
      ? '全部卡池'
      : isSingleGameFull
        ? `${primaryGame.name} · 全池`
        : selectedGameIds.length === 1
          ? `${primaryGame.name}`
          : selectedGameIds.map((id) => GAME_MAP[id].name).join(' / ');

  return {
    selectedPoolIds: validOptions.map((o) => o.id),
    selectedGameIds,
    poolTitle,
    poolSubtitle: `${selectedGameIds.length} 款游戏`,
    pityGroupKey: selectedGameIds.length === 1 ? `${selectedGameIds[0]}:all` : 'custom:mixed',
    featured5Ids: [],
    featured4Ids: [],
    displayFeatured5Ids,
    displayFeatured4Ids,
    pool5,
    pool4,
    pool3,
    accentColors: [primaryGame.accentColor, secondaryGame.secondaryColor],
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 首页立绘精选与轮播队列算法：
 * 1. 仅选角色（不含武器/光锥）
 * 2. 常驻角色仅在其首发/UP 卡池被选中时展示，不把常驻歪卡池角色塞进舞台轮播
 * 3. 尽可能覆盖不同的已选游戏，且每轮随机打乱游戏展示顺序（不固定从左到右的游戏次序）
 * 4. 同一游戏内优先展示当期 UP 角色，其余已选首发/限定角色随机排列
 */
export function getShowcaseRoster(pool: ActivePoolContext, maxCount = 24): CharacterItem[] {
  const isCharacter = (c: CharacterItem) => c.itemType !== 'weapon' && c.itemType !== 'lightcone';
  const featured5Set = new Set(pool.displayFeatured5Ids);
  const featured4Set = new Set(pool.displayFeatured4Ids);

  // 找出当前已选卡池中标记为「当期」的 UP 5★/6★ 角色，优先排在首轮展示
  const currentFeatured5Set = new Set<string>();
  for (const poolId of pool.selectedPoolIds) {
    const opt = POOL_OPTION_MAP[poolId];
    if (opt?.kind === 'banner' && opt.banner?.isCurrent) {
      for (const cid of opt.banner.featured5Ids) {
        currentFeatured5Set.add(cid);
      }
    }
  }

  const allChars = dedupeById([...pool.pool5, ...pool.pool4, ...pool.pool3]).filter(isCharacter);

  const queuesByGame: Record<GameId, CharacterItem[]> = {
    genshin: [],
    hsr: [],
    wuwa: [],
    arknights: [],
  };

  for (const gId of pool.selectedGameIds) {
    const gameChars = allChars.filter((c) => c.gameId === gId);
    // 1. 已选当期 UP 高星（含该期首发常驻）
    const tierCurrent = shuffleArray(gameChars.filter((c) => currentFeatured5Set.has(c.id)));
    // 2. 其他已选首发卡池的 UP 高星（常驻角色仅在选了其首发池时进入此列）
    const tierFeaturedOther = shuffleArray(
      gameChars.filter((c) => featured5Set.has(c.id) && !currentFeatured5Set.has(c.id)),
    );
    // 3. 若选了全池等情况，补充其余限定高星（严格排除无首发池的常驻歪卡角色）
    const tierLimitedOther = shuffleArray(
      gameChars.filter((c) => c.rarity === 5 && c.isLimited && !featured5Set.has(c.id)),
    );

    const eligible5 = dedupeById([...tierCurrent, ...tierFeaturedOther, ...tierLimitedOther]);
    if (eligible5.length > 0) {
      queuesByGame[gId] = eligible5;
    } else {
      // 极端兜底：仅当所选池中完全没有符合条件的高星角色时，才回退展示该池 UP 4★
      queuesByGame[gId] = shuffleArray(gameChars.filter((c) => featured4Set.has(c.id)));
    }
  }

  const result: CharacterItem[] = [];
  const cursors: Record<GameId, number> = {
    genshin: 0,
    hsr: 0,
    wuwa: 0,
    arknights: 0,
  };

  while (result.length < maxCount) {
    let addedInRound = false;
    // 每一轮（每组 4 人）随机打乱游戏顺序，避免固定排序
    const roundGames = shuffleArray(pool.selectedGameIds);
    for (const gId of roundGames) {
      if (result.length >= maxCount) break;
      const queue = queuesByGame[gId];
      const idx = cursors[gId];
      if (idx < queue.length) {
        result.push(queue[idx]);
        cursors[gId] = idx + 1;
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
  }

  return result;
}

export function pickShowcaseCharacters(pool: ActivePoolContext, maxCount = 4): CharacterItem[] {
  return getShowcaseRoster(pool, maxCount);
}

export function getCurrent5StarProbability(pity5: number, rule: RulePreset): number {
  const nextPullNumber = pity5 + 1;
  if (nextPullNumber >= rule.hardPity5) {
    return 1;
  }
  if (nextPullNumber >= rule.softPityStart) {
    const extraSteps = nextPullNumber - rule.softPityStart + 1;
    return Math.min(1, rule.base5Rate + extraSteps * rule.softPityStep);
  }
  return rule.base5Rate;
}

function pickRandom<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

function generateUid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function executePulls(params: {
  count: 1 | 10;
  pool: ActivePoolContext;
  rulePresetId: RulePresetId;
  pity: PityState;
  ownedCounts: Record<string, number>;
}): {
  batch: PullBatchResult;
  nextPity: PityState;
  nextOwnedCounts: Record<string, number>;
} {
  const { count, pool, rulePresetId } = params;
  const rule = RULE_PRESET_MAP[rulePresetId];
  const nextPity: PityState = { ...params.pity };
  const nextOwnedCounts: Record<string, number> = { ...params.ownedCounts };

  const items: PullResultItem[] = [];
  const now = Date.now();

  const hasFeatured5 = pool.featured5Ids.length > 0;
  const featured5Chars = pool.pool5.filter((c) => pool.featured5Ids.includes(c.id));
  const offBanner5Chars = pool.pool5.filter((c) => !pool.featured5Ids.includes(c.id));

  const hasFeatured4 = pool.featured4Ids.length > 0;
  const featured4Chars = pool.pool4.filter((c) => pool.featured4Ids.includes(c.id));
  const offBanner4Chars = pool.pool4.filter((c) => !pool.featured4Ids.includes(c.id));

  for (let i = 0; i < count; i++) {
    const rate5 = getCurrent5StarProbability(nextPity.pity5, rule);
    const rate4 = nextPity.pity4 + 1 >= rule.hardPity4 ? 1 : rule.base4Rate;
    const roll = Math.random();

    let rarity: UnifiedRarity = 3;
    if (roll < rate5) {
      rarity = 5;
    } else if (roll < rate5 + rate4) {
      rarity = 4;
    }

    let character: CharacterItem;
    let isFeatured = false;
    let isLost5050 = false;
    let pityUsed5 = nextPity.pity5 + 1;

    if (rarity === 5) {
      nextPity.pity5 = 0;
      nextPity.pity4 += 1;

      if (hasFeatured5 && featured5Chars.length > 0) {
        const wonUp =
          (rule.has5050Guarantee && nextPity.guaranteed5) ||
          offBanner5Chars.length === 0 ||
          Math.random() < rule.featured5WinRate;

        if (wonUp) {
          character = pickRandom(featured5Chars);
          isFeatured = true;
          nextPity.guaranteed5 = false;
        } else {
          character = pickRandom(offBanner5Chars);
          isLost5050 = true;
          if (rule.has5050Guarantee) {
            nextPity.guaranteed5 = true;
          }
        }
      } else {
        character = pickRandom(pool.pool5);
      }
    } else if (rarity === 4) {
      nextPity.pity5 += 1;
      nextPity.pity4 = 0;
      pityUsed5 = nextPity.pity5;

      if (hasFeatured4 && featured4Chars.length > 0) {
        const wonUp4 =
          nextPity.guaranteed4 ||
          offBanner4Chars.length === 0 ||
          Math.random() < rule.featured4WinRate;

        if (wonUp4) {
          character = pickRandom(featured4Chars);
          isFeatured = true;
          nextPity.guaranteed4 = false;
        } else {
          character = pickRandom(offBanner4Chars);
          nextPity.guaranteed4 = true;
        }
      } else {
        character = pickRandom(pool.pool4);
      }
    } else {
      nextPity.pity5 += 1;
      nextPity.pity4 += 1;
      pityUsed5 = nextPity.pity5;
      character = pickRandom(pool.pool3);
    }

    const prevOwned = nextOwnedCounts[character.id] ?? 0;
    const isNew = prevOwned === 0;
    nextOwnedCounts[character.id] = prevOwned + 1;

    items.push({
      uid: generateUid(),
      character,
      isNew,
      isFeatured,
      isLost5050,
      pityUsed5,
      timestamp: now + i,
    });
  }

  const maxRarity = items.reduce<UnifiedRarity>(
    (max, item) => (item.character.rarity > max ? item.character.rarity : max),
    3,
  );

  const isFakePurpleToGold = maxRarity === 5 && Math.random() < rule.fakePurpleChance;

  return {
    batch: {
      items,
      maxRarity,
      isFakePurpleToGold,
      poolTitle: pool.poolTitle,
      rulePresetId,
      timestamp: now,
    },
    nextPity,
    nextOwnedCounts,
  };
}
