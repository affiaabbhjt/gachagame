import { Check, ChevronDown, ChevronRight, Minus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { GAMES } from '../data/games';
import { ALL_POOL_OPTION_IDS, getPoolOptionsByGame } from '../engine/gachaEngine';
import type { ActivePoolContext, CharacterItem, GameId } from '../types/gacha';
import { PoolDrawerLandscape } from './PoolDrawerLandscape';
import { matchesPoolQuery, PoolGameTree } from './PoolGameTree';
import { PoolRosterTab } from './PoolRosterTab';

interface PoolDrawerProps {
  open: boolean;
  selectedPoolIds: string[];
  activePool: ActivePoolContext | null;
  compactLandscape?: boolean;
  onClose: () => void;
  onTogglePool: (poolId: string) => void;
  onToggleGameAll: (gameId: GameId) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onInspectCharacter: (ch: CharacterItem) => void;
}

export function PoolDrawer({
  open,
  selectedPoolIds,
  activePool,
  compactLandscape = false,
  onClose,
  onTogglePool,
  onToggleGameAll,
  onSelectAll,
  onClearAll,
  onInspectCharacter,
}: PoolDrawerProps) {
  const [tab, setTab] = useState<'select' | 'roster'>('select');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLandscapeGame, setActiveLandscapeGame] = useState<GameId>('genshin');
  const [expandedGames, setExpandedGames] = useState<Record<GameId, boolean>>({
    genshin: true,
    hsr: false,
    wuwa: false,
    arknights: false,
  });
  const [expandedHistory, setExpandedHistory] = useState<Record<GameId, boolean>>({
    genshin: false,
    hsr: false,
    wuwa: false,
    arknights: false,
  });
  const [expandedEras, setExpandedEras] = useState<Record<string, boolean>>({});

  const selectedSet = new Set(selectedPoolIds);
  const allSelected = selectedPoolIds.length === ALL_POOL_OPTION_IDS.length;
  const noneSelected = selectedPoolIds.length === 0;
  const query = searchQuery.trim().toLowerCase();

  if (!open) return null;

  const toggleExpand = (gameId: GameId) => {
    setExpandedGames((prev) => ({ ...prev, [gameId]: !prev[gameId] }));
  };

  const toggleHistoryExpand = (gameId: GameId) => {
    setExpandedHistory((prev) => ({ ...prev, [gameId]: !prev[gameId] }));
  };

  const toggleEraExpand = (eraKey: string) => {
    setExpandedEras((prev) => ({ ...prev, [eraKey]: !prev[eraKey] }));
  };

  if (compactLandscape) {
    return (
      <PoolDrawerLandscape
        tab={tab}
        searchQuery={searchQuery}
        query={query}
        activeGame={activeLandscapeGame}
        selectedPoolIds={selectedPoolIds}
        selectedSet={selectedSet}
        activePool={activePool}
        expandedHistory={expandedHistory}
        expandedEras={expandedEras}
        allSelected={allSelected}
        noneSelected={noneSelected}
        onChangeTab={setTab}
        onChangeSearch={setSearchQuery}
        onSelectActiveGame={setActiveLandscapeGame}
        onClose={onClose}
        onTogglePool={onTogglePool}
        onToggleGameAll={onToggleGameAll}
        onSelectAll={onSelectAll}
        onClearAll={onClearAll}
        onToggleHistory={toggleHistoryExpand}
        onToggleEra={toggleEraExpand}
        onInspectCharacter={onInspectCharacter}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        className="glass-panel flex h-full w-full max-w-[400px] flex-col overflow-hidden border-r border-white/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-slate-950/70 p-1">
            <button
              type="button"
              onClick={() => setTab('select')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'select'
                  ? 'border border-sky-400/40 bg-sky-500/25 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              选择卡池
            </button>
            <button
              type="button"
              onClick={() => setTab('roster')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'roster'
                  ? 'border border-amber-400/45 bg-amber-400/20 text-amber-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              池内名单
            </button>
          </div>

          <button
            type="button"
            aria-label="关闭卡池面板"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="shrink-0 border-b border-white/10 px-4 py-2.5 sm:px-5 sm:py-3">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tab === 'select' ? '搜索角色 / 卡池 / 版本…' : '搜索池内角色或武器…'}
              className="w-full rounded-xl border border-white/15 bg-slate-950/70 py-2 pr-8 pl-8 text-xs text-white placeholder-slate-500 outline-none transition focus:border-sky-400/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {tab === 'select' ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 sm:px-5">
              <span className="text-xs font-bold text-slate-300 tabular-nums">
                已选 {selectedPoolIds.length} / {ALL_POOL_OPTION_IDS.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={allSelected}
                  onClick={onSelectAll}
                  className="cursor-pointer rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-100 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  全选
                </button>
                <button
                  type="button"
                  disabled={noneSelected}
                  onClick={onClearAll}
                  className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-slate-200 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  全不选
                </button>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-4 sm:p-5">
              {GAMES.map((game) => {
                const options = getPoolOptionsByGame(game.id);
                const bannerOptions = options.slice(1);
                const filteredBanners = bannerOptions.filter((opt) =>
                  matchesPoolQuery(game, opt, query),
                );
                const gameMatched =
                  !query || game.name.toLowerCase().includes(query) || filteredBanners.length > 0;
                if (!gameMatched) return null;

                const selectedCount = options.filter((o) => selectedSet.has(o.id)).length;
                const isAllGameSelected = selectedCount === options.length;
                const isPartialSelected = selectedCount > 0 && selectedCount < options.length;
                const isExpanded = query ? true : expandedGames[game.id];

                return (
                  <div
                    key={game.id}
                    className="shrink-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/55"
                    style={
                      selectedCount > 0 ? { borderColor: `${game.accentColor}66` } : undefined
                    }
                  >
                    <div className="flex items-center gap-2.5 px-3 py-2.5">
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
                          <span
                            className={`rounded px-1.5 py-0.5 text-xs font-bold tabular-nums ${
                              selectedCount > 0
                                ? 'bg-white/10 text-amber-200'
                                : 'bg-white/5 text-slate-500'
                            }`}
                          >
                            {selectedCount}/{options.length}
                          </span>
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </div>
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-white/10 bg-slate-900/50 p-2 pl-3.5">
                        <PoolGameTree
                          game={game}
                          options={options}
                          selectedSet={selectedSet}
                          query={query}
                          isHistoryOpen={query ? true : expandedHistory[game.id]}
                          expandedEras={expandedEras}
                          onTogglePool={onTogglePool}
                          onToggleHistory={() => toggleHistoryExpand(game.id)}
                          onToggleEra={toggleEraExpand}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <PoolRosterTab
            activePool={activePool}
            query={query}
            onInspectCharacter={onInspectCharacter}
          />
        )}
      </aside>
    </div>
  );
}
