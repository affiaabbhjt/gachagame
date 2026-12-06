import { Check, Minus, Search, X } from 'lucide-react';
import { GAMES } from '../data/games';
import { ALL_POOL_OPTION_IDS, getPoolOptionsByGame } from '../engine/gachaEngine';
import type { ActivePoolContext, CharacterItem, GameId } from '../types/gacha';
import { matchesPoolQuery, PoolGameTree } from './PoolGameTree';
import { PoolRosterTab } from './PoolRosterTab';

interface PoolDrawerLandscapeProps {
  tab: 'select' | 'roster';
  searchQuery: string;
  query: string;
  activeGame: GameId;
  selectedPoolIds: string[];
  selectedSet: Set<string>;
  activePool: ActivePoolContext | null;
  expandedHistory: Record<GameId, boolean>;
  expandedEras: Record<string, boolean>;
  allSelected: boolean;
  noneSelected: boolean;
  onChangeTab: (tab: 'select' | 'roster') => void;
  onChangeSearch: (value: string) => void;
  onSelectActiveGame: (gameId: GameId) => void;
  onClose: () => void;
  onTogglePool: (poolId: string) => void;
  onToggleGameAll: (gameId: GameId) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onToggleHistory: (gameId: GameId) => void;
  onToggleEra: (eraKey: string) => void;
  onInspectCharacter: (ch: CharacterItem) => void;
}

export function PoolDrawerLandscape({
  tab,
  searchQuery,
  query,
  activeGame,
  selectedPoolIds,
  selectedSet,
  activePool,
  expandedHistory,
  expandedEras,
  allSelected,
  noneSelected,
  onChangeTab,
  onChangeSearch,
  onSelectActiveGame,
  onClose,
  onTogglePool,
  onToggleGameAll,
  onSelectAll,
  onClearAll,
  onToggleHistory,
  onToggleEra,
  onInspectCharacter,
}: PoolDrawerLandscapeProps) {
  const gamesToShowInRight = query
    ? GAMES.filter((g) => {
        const opts = getPoolOptionsByGame(g.id);
        return (
          g.name.toLowerCase().includes(query) ||
          opts.slice(1).some((opt) => matchesPoolQuery(g, opt, query))
        );
      })
    : GAMES.filter((g) => g.id === activeGame);

  return (
    <div
      className="fixed inset-0 z-50 flex bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        className="glass-panel flex h-full w-full max-w-[780px] flex-row overflow-hidden border-r border-white/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 左栏：模式切换 + 游戏列表 + 全选/全不选 */}
        <div className="flex w-[210px] shrink-0 flex-col border-r border-white/10 bg-slate-950/60">
          <div className="shrink-0 border-b border-white/10 p-2">
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-slate-950/80 p-1">
              <button
                type="button"
                onClick={() => onChangeTab('select')}
                className={`cursor-pointer rounded-lg py-1 text-xs font-bold transition ${
                  tab === 'select'
                    ? 'border border-sky-400/40 bg-sky-500/25 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                选择卡池
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('roster')}
                className={`cursor-pointer rounded-lg py-1 text-xs font-bold transition ${
                  tab === 'roster'
                    ? 'border border-amber-400/45 bg-amber-400/20 text-amber-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                池内名单
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2">
            {GAMES.map((game) => {
              const options = getPoolOptionsByGame(game.id);
              const selectedCount = options.filter((o) => selectedSet.has(o.id)).length;
              const isAllGameSelected = selectedCount === options.length;
              const isPartialSelected = selectedCount > 0 && selectedCount < options.length;
              const isActive = tab === 'select' && activeGame === game.id && !query;

              return (
                <div
                  key={game.id}
                  className={`flex items-center gap-2 rounded-xl border px-2 py-2 transition ${
                    isActive
                      ? 'border-sky-400/50 bg-sky-500/15'
                      : 'border-white/10 bg-slate-900/50 hover:bg-white/5'
                  }`}
                >
                  <button
                    type="button"
                    aria-label={`选择${game.name}全部卡池`}
                    onClick={() => onToggleGameAll(game.id)}
                    className={`flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border transition ${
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
                    onClick={() => {
                      onChangeTab('select');
                      onSelectActiveGame(game.id);
                    }}
                    className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-1 text-left"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: game.accentColor }}
                      />
                      <span className="truncate text-xs font-bold text-white">{game.name}</span>
                    </span>
                    <span
                      className={`shrink-0 rounded px-1 py-0.5 text-[11px] font-bold tabular-nums ${
                        selectedCount > 0
                          ? 'bg-white/10 text-amber-200'
                          : 'bg-white/5 text-slate-500'
                      }`}
                    >
                      {selectedCount}/{options.length}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="shrink-0 space-y-1.5 border-t border-white/10 p-2">
            <div className="text-center text-[11px] font-bold text-slate-300 tabular-nums">
              已选 {selectedPoolIds.length} / {ALL_POOL_OPTION_IDS.length}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={allSelected}
                onClick={onSelectAll}
                className="cursor-pointer rounded-lg border border-sky-400/40 bg-sky-500/15 py-1 text-xs font-bold text-sky-100 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                全选
              </button>
              <button
                type="button"
                disabled={noneSelected}
                onClick={onClearAll}
                className="cursor-pointer rounded-lg border border-white/15 bg-white/5 py-1 text-xs font-bold text-slate-200 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                全不选
              </button>
            </div>
          </div>
        </div>

        {/* 右栏：单行搜索 + 关闭按钮 + 宽屏 2 列滚动列表 */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-3 py-2">
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onChangeSearch(e.target.value)}
                placeholder={tab === 'select' ? '搜索角色 / 卡池 / 版本…' : '搜索池内角色或武器…'}
                className="w-full rounded-xl border border-white/15 bg-slate-950/70 py-1.5 pr-7 pl-8 text-xs text-white placeholder-slate-500 outline-none transition focus:border-sky-400/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onChangeSearch('')}
                  className="absolute right-2 cursor-pointer text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              aria-label="关闭卡池面板"
              onClick={onClose}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {tab === 'select' ? (
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
              {gamesToShowInRight.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">无匹配卡池</div>
              ) : (
                gamesToShowInRight.map((game) => {
                  const options = getPoolOptionsByGame(game.id);
                  return (
                    <div key={game.id} className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: game.accentColor }}
                        />
                        <span>{game.name}</span>
                      </div>
                      <PoolGameTree
                        game={game}
                        options={options}
                        selectedSet={selectedSet}
                        query={query}
                        isHistoryOpen={query ? true : expandedHistory[game.id]}
                        expandedEras={expandedEras}
                        twoColumnItems
                        onTogglePool={onTogglePool}
                        onToggleHistory={() => onToggleHistory(game.id)}
                        onToggleEra={onToggleEra}
                      />
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <PoolRosterTab
              activePool={activePool}
              query={query}
              compactLandscape
              onInspectCharacter={onInspectCharacter}
            />
          )}
        </div>
      </aside>
    </div>
  );
}
