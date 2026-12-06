import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import type { GameMeta, PoolOption } from '../types/gacha';

interface PoolGameTreeProps {
  game: GameMeta;
  options: PoolOption[];
  selectedSet: Set<string>;
  query: string;
  isHistoryOpen: boolean;
  expandedEras: Record<string, boolean>;
  twoColumnItems?: boolean;
  onTogglePool: (poolId: string) => void;
  onToggleHistory: () => void;
  onToggleEra: (eraKey: string) => void;
}

export function matchesPoolQuery(game: GameMeta, opt: PoolOption, query: string): boolean {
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
}

export function PoolGameTree({
  game,
  options,
  selectedSet,
  query,
  isHistoryOpen,
  expandedEras,
  twoColumnItems = false,
  onTogglePool,
  onToggleHistory,
  onToggleEra,
}: PoolGameTreeProps) {
  const fullOption = options[0];
  const bannerOptions = options.slice(1);
  const filteredBanners = bannerOptions.filter((opt) => matchesPoolQuery(game, opt, query));
  const currentBanners = filteredBanners.filter((o) => o.banner?.isCurrent);
  const pastBanners = filteredBanners.filter((o) => !o.banner?.isCurrent);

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

  const renderOptionButton = (opt: PoolOption) => {
    const checked = selectedSet.has(opt.id);
    return (
      <button
        key={opt.id}
        type="button"
        onClick={() => onTogglePool(opt.id)}
        className={`flex min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
          checked
            ? 'border-amber-400/50 bg-amber-400/12 text-white'
            : 'border-white/5 bg-slate-900/40 text-slate-300 hover:bg-white/5'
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
            <div className="truncate text-[11px] text-slate-400">
              {opt.banner ? `${opt.banner.version} · ${opt.banner.subtitle}` : opt.subLabel}
            </div>
          </div>
        </div>

        {opt.banner && (
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${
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

  const listGridClass = twoColumnItems ? 'grid grid-cols-2 gap-1.5' : 'flex flex-col gap-1';

  return (
    <div className="flex flex-col gap-1.5">
      <div className={listGridClass}>
        {fullOption &&
          (!query || game.name.toLowerCase().includes(query)) &&
          renderOptionButton(fullOption)}
        {currentBanners.map(renderOptionButton)}
      </div>

      {pastBanners.length > 0 && (
        <div className="mt-0.5 border-t border-white/10 pt-1">
          <button
            type="button"
            onClick={onToggleHistory}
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
            <div className="mt-1 flex flex-col gap-1.5 pl-0.5">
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
                      onClick={() => onToggleEra(eraKey)}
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
                      <div className={`border-t border-white/5 p-1.5 ${listGridClass}`}>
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
  );
}
