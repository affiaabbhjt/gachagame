import { useMemo } from 'react';
import { GAME_MAP } from '../data/games';
import { isCharacterItem } from '../engine/gachaEngine';
import type { ActivePoolContext, CharacterItem, GameId } from '../types/gacha';

interface PoolRosterTabProps {
  activePool: ActivePoolContext | null;
  query: string;
  compactLandscape?: boolean;
  onInspectCharacter: (ch: CharacterItem) => void;
}

const GAME_ORDER: Record<GameId, number> = {
  genshin: 0,
  hsr: 1,
  wuwa: 2,
  arknights: 3,
};

const RARITY_LEVELS = [6, 5, 4, 3] as const;

export function PoolRosterTab({
  activePool,
  query,
  compactLandscape = false,
  onInspectCharacter,
}: PoolRosterTabProps) {
  // 按真实稀有度分组（6★ / 5★ / 4★ / 3★），组内按「角色优先 > 当期 UP 优先 > 游戏顺序」排序
  const rosterByNativeRarity = useMemo(() => {
    if (!activePool) return [];
    const upSet = new Set([
      ...activePool.displayFeatured5Ids,
      ...activePool.displayFeatured4Ids,
    ]);

    const seen = new Set<string>();
    const all = [...activePool.pool5, ...activePool.pool4, ...activePool.pool3].filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });

    const filtered = query
      ? all.filter(
          (item) =>
            item.name.toLowerCase().includes(query) ||
            GAME_MAP[item.gameId].name.toLowerCase().includes(query) ||
            item.elementOrClass.toLowerCase().includes(query),
        )
      : all;

    return RARITY_LEVELS.map((num) => ({
      num,
      items: filtered
        .filter((item) => item.nativeRarityNum === num)
        .sort((a, b) => {
          const charDiff = Number(isCharacterItem(b)) - Number(isCharacterItem(a));
          if (charDiff !== 0) return charDiff;
          const upDiff = Number(upSet.has(b.id)) - Number(upSet.has(a.id));
          if (upDiff !== 0) return upDiff;
          return GAME_ORDER[a.gameId] - GAME_ORDER[b.gameId];
        }),
    })).filter((group) => group.items.length > 0);
  }, [activePool, query]);

  if (!activePool) {
    return (
      <div className={`min-h-0 flex-1 overflow-y-auto ${compactLandscape ? 'p-3' : 'p-5'}`}>
        <div className="py-12 text-center text-xs text-slate-500">未选择卡池</div>
      </div>
    );
  }

  return (
    <div className={`min-h-0 flex-1 overflow-y-auto ${compactLandscape ? 'p-3' : 'p-5'}`}>
      <div className="space-y-4">
        <div className="text-sm font-black text-white">{activePool.poolTitle}</div>
        {rosterByNativeRarity.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">无匹配结果</div>
        ) : (
          rosterByNativeRarity.map(({ num, items }) => {
            const titleColor =
              num === 6
                ? 'text-orange-300'
                : num === 5
                  ? 'text-amber-300'
                  : num === 4
                    ? 'text-purple-300'
                    : 'text-sky-300';

            return (
              <div key={num}>
                <div className={`mb-2 text-xs font-bold ${titleColor}`}>
                  {num}★ ({items.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((ch) => {
                    const isUp =
                      activePool.displayFeatured5Ids.includes(ch.id) ||
                      activePool.displayFeatured4Ids.includes(ch.id);
                    const game = GAME_MAP[ch.gameId];

                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onInspectCharacter(ch)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          isUp
                            ? 'border-amber-400/60 bg-amber-400/20 text-amber-100'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        {isUp && <span className="mr-1 font-bold text-amber-300">UP</span>}
                        {ch.name}
                        <span className="ml-1 opacity-80" style={{ color: game.accentColor }}>
                          {game.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
