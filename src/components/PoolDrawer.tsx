import { Check, ChevronDown, ChevronRight, Minus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { GAMES } from '../data/games';
import { ALL_POOL_OPTION_IDS, getPoolOptionsByGame } from '../engine/gachaEngine';
import type { ActivePoolContext, CharacterItem, GameId, PoolOption } from '../types/gacha';
import { PoolRosterTab } from './PoolRosterTab';

interface PoolDrawerProps {
  open: boolean;
  selectedPoolIds: string[];
  activePool: ActivePoolContext | null;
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
  onClose,
  onTogglePool,
  onToggleGameAll,
  onSelectAll,
  onClearAll,
  onInspectCharacter,
}: PoolDrawerProps) {
  const [tab, setTab] = useState<'select' | 'roster'>('select');
  const [searchQuery, setSearchQuery] = useState('');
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

  return (
    <div
      className="fixed inset-0 z-50 flex bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        className="glass-panel flex h-full w-full max-w-[400px] flex-col border-r border-white/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部切换 */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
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
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 顶部搜索栏 */}
        <div className="border-b border-white/10 px-5 py-3">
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
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* 全选 / 全不选 */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-5 py-2.5">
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

            {/* 一级游戏 + 二级卡池树（全池置顶 -> 当期卡池 -> 按大版本/年份折叠的往期首发卡池） */}
            <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-5">
              {GAMES.map((game) => {
                const options = getPoolOptionsByGame(game.id);
                const fullOption = options[0];
                const bannerOptions = options.slice(1);

                const matchesQuery = (opt: PoolOption) => {
                  if (!query) return true;
                  const hay = [
                    game.name,
                    opt.name,
                    opt.subLabel,
                    opt.banner?.subtitle ?? '',
                    opt.banner?.version ?? '',
                    opt.banner?.era ?? '',
                  ]
                    .join(' ')
                    .toLowerCase();
                  return hay.includes(query);
                };

                const filteredBanners = bannerOptions.filter(matchesQuery);
                const gameMatched = !query || game.name.toLowerCase().includes(query) || filteredBanners.length > 0;
                if (!gameMatched) return null;

                const currentBanners = filteredBanners.filter((o) => o.banner?.isCurrent);
                const pastBanners = filteredBanners.filter((o) => !o.banner?.isCurrent);

                // 将往期首发卡池按大版本/年份分组（维持时间倒序）
                const eraGroups: Array<{ era: string; items: PoolOption[] }> = [];
                for (const opt of pastBanners) {
                  const era = opt.banner?.era || '其他';
                  let group = eraGroups.find((g) => g.era === era);
                  if (!group) {
                    group = { era, items: [] };
                    eraGroups.push(group);
                  }
                  group.items.push(opt);
                }

                const selectedCount = options.filter((o) => selectedSet.has(o.id)).length;
                const isAllGameSelected = selectedCount === options.length;
                const isPartialSelected = selectedCount > 0 && selectedCount < options.length;
                const isExpanded = query ? true : expandedGames[game.id];
                const isHistoryOpen = query ? true : expandedHistory[game.id];

                const renderOptionButton = (opt: PoolOption) => {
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
                          <div className="truncate text-xs text-slate-400">
                            {opt.banner
                              ? `${opt.banner.version} · ${opt.banner.subtitle}`
                              : opt.subLabel}
                          </div>
                        </div>
                      </div>

                      {opt.banner && (
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-bold ${
                            opt.banner.isCurrent
                              ? 'bg-amber-400/20 text-amber-200'
                              : opt.banner.tag === '限定'
                                ? 'bg-orange-400/20 text-orange-200'
                                : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {opt.banner.tag}
                        </span>
                      )}
                    </button>
                  );
                };

                return (
                  <div
                    key={game.id}
                    className="shrink-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/55"
                    style={
                      selectedCount > 0
                        ? { borderColor: `${game.accentColor}66` }
                        : undefined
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
                          {/* 始终显示已选卡池数量（含 0/N） */}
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
                      <div className="flex flex-col gap-1 border-t border-white/10 bg-slate-900/50 p-2 pl-4">
                        {/* 全池始终置顶 */}
                        {fullOption &&
                          (!query || game.name.toLowerCase().includes(query)) &&
                          renderOptionButton(fullOption)}

                        {/* 当期卡池直接展示 */}
                        {currentBanners.map(renderOptionButton)}

                        {/* 往期首发卡池（默认折叠，展开后按大版本/年份分组折叠） */}
                        {pastBanners.length > 0 && (
                          <div className="mt-1 border-t border-white/10 pt-1">
                            <button
                              type="button"
                              onClick={() => toggleHistoryExpand(game.id)}
                              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
                            >
                              <span>往期首发卡池 ({pastBanners.length})</span>
                              {isHistoryOpen ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                            </button>

                            {isHistoryOpen && (
                              <div className="mt-1 flex flex-col gap-1.5 pl-1">
                                {eraGroups.map(({ era, items }) => {
                                  const eraKey = `${game.id}::${era}`;
                                  const eraSelected = items.filter((o) => selectedSet.has(o.id)).length;
                                  const isEraOpen = query ? true : Boolean(expandedEras[eraKey]);

                                  return (
                                    <div
                                      key={eraKey}
                                      className="rounded-lg border border-white/5 bg-slate-950/40"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => toggleEraExpand(eraKey)}
                                        className="flex w-full cursor-pointer items-center justify-between px-2.5 py-1.5 text-xs font-bold text-slate-300 transition hover:bg-white/5"
                                      >
                                        <span>{era}</span>
                                        <div className="flex items-center gap-1.5">
                                          <span
                                            className={`text-xs tabular-nums ${
                                              eraSelected > 0 ? 'text-amber-200' : 'text-slate-500'
                                            }`}
                                          >
                                            {eraSelected}/{items.length}
                                          </span>
                                          {isEraOpen ? (
                                            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                                          ) : (
                                            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                                          )}
                                        </div>
                                      </button>

                                      {isEraOpen && (
                                        <div className="flex flex-col gap-1 border-t border-white/5 p-1.5">
                                          {items.map(renderOptionButton)}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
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
