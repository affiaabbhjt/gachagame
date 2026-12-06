import { Check, ChevronDown, ChevronRight, Minus } from 'lucide-react';
import { useState } from 'react';
import { GAMES } from '../data/games';
import { ALL_POOL_OPTION_IDS, getPoolOptionsByGame } from '../engine/gachaEngine';
import type { GameId } from '../types/gacha';

interface PoolSelectorProps {
  selectedPoolIds: string[];
  onTogglePool: (poolId: string) => void;
  onToggleGameAll: (gameId: GameId) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
}

export function PoolSelector({
  selectedPoolIds,
  onTogglePool,
  onToggleGameAll,
  onSelectAll,
  onClearAll,
}: PoolSelectorProps) {
  const [expandedGames, setExpandedGames] = useState<Record<GameId, boolean>>({
    genshin: true,
    hsr: false,
    wuwa: false,
    arknights: false,
  });

  const selectedSet = new Set(selectedPoolIds);
  const allSelected = selectedPoolIds.length === ALL_POOL_OPTION_IDS.length;
  const noneSelected = selectedPoolIds.length === 0;

  const toggleExpand = (gameId: GameId) => {
    setExpandedGames((prev) => ({ ...prev, [gameId]: !prev[gameId] }));
  };

  return (
    <aside className="glass-panel flex flex-col gap-3 rounded-2xl p-4 lg:w-[320px] lg:shrink-0">
      {/* 顶部：全选 / 全不选 按钮 */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-300">
          卡池 ({selectedPoolIds.length}/{ALL_POOL_OPTION_IDS.length})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={allSelected}
            onClick={onSelectAll}
            className="cursor-pointer rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-100 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            全选
          </button>
          <button
            type="button"
            disabled={noneSelected}
            onClick={onClearAll}
            className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-200 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            全不选
          </button>
        </div>
      </div>

      {/* 一级游戏 + 二级卡池树形菜单 */}
      <div className="flex flex-col gap-2">
        {GAMES.map((game) => {
          const options = getPoolOptionsByGame(game.id);
          const selectedCount = options.filter((o) => selectedSet.has(o.id)).length;
          const isAllGameSelected = selectedCount === options.length;
          const isPartialSelected = selectedCount > 0 && selectedCount < options.length;
          const isExpanded = expandedGames[game.id];

          return (
            <div
              key={game.id}
              className="overflow-hidden rounded-xl border border-white/10 bg-slate-950/55"
              style={
                selectedCount > 0
                  ? { borderColor: `${game.accentColor}66` }
                  : undefined
              }
            >
              {/* 一级菜单：游戏行 */}
              <div className="flex items-center gap-2 px-3 py-2.5">
                <button
                  type="button"
                  aria-label={`选择${game.name}全部卡池`}
                  onClick={() => onToggleGameAll(game.id)}
                  className={`flex h-4.5 w-4.5 shrink-0 cursor-pointer items-center justify-center rounded border transition ${
                    isAllGameSelected || isPartialSelected
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-slate-600 bg-slate-900 hover:border-slate-400'
                  }`}
                >
                  {isAllGameSelected && <Check className="h-3 w-3 stroke-[3]" />}
                  {isPartialSelected && <Minus className="h-3 w-3 stroke-[3]" />}
                </button>

                <button
                  type="button"
                  onClick={() => toggleExpand(game.id)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 text-left"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: game.accentColor }}
                    />
                    <span className="truncate text-sm font-bold text-white">{game.name}</span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 text-slate-400">
                    {selectedCount > 0 && (
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 tabular-nums">
                        {selectedCount}/{options.length}
                      </span>
                    )}
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </div>
                </button>
              </div>

              {/* 二级菜单：该游戏内的具体卡池 */}
              {isExpanded && (
                <div className="flex flex-col gap-1 border-t border-white/10 bg-slate-900/50 p-2 pl-4">
                  {options.map((opt) => {
                    const checked = selectedSet.has(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onTogglePool(opt.id)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                          checked
                            ? 'border-amber-400/50 bg-amber-400/12 text-white'
                            : 'border-transparent bg-transparent text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                              checked
                                ? 'border-amber-300 bg-amber-400 text-slate-950'
                                : 'border-slate-600 bg-slate-950'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold">{opt.name}</div>
                            <div className="truncate text-[10px] text-slate-400">{opt.subLabel}</div>
                          </div>
                        </div>

                        {opt.banner && (
                          <span
                            className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: `${opt.banner.accentColors[0]}24`,
                              color: opt.banner.accentColors[0],
                            }}
                          >
                            UP
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
