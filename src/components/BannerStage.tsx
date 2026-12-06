import { ChevronLeft, ChevronRight, Layers, Sparkles, Star } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GAME_MAP } from '../data/games';
import { getRarityTheme } from '../data/rarityTheme';
import { getShowcaseRoster } from '../engine/gachaEngine';
import { getOptimizedArtUrl } from '../engine/imageUrl';
import type { ActivePoolContext, CharacterItem, GameId } from '../types/gacha';

interface BannerStageProps {
  pool: ActivePoolContext | null;
  selectedPoolCount: number;
  paused?: boolean;
  onOpenPools: () => void;
  onInspectCharacter: (ch: CharacterItem) => void;
  onPull: (count: 1 | 10) => void;
}

const PAGE_SIZE = 4;
const CAROUSEL_INTERVAL_MS = 5500;
const FADE_DURATION_MS = 340;

const GAME_ART_STYLE: Record<GameId, { heightNum: number; offsetY: string }> = {
  genshin: { heightNum: 114, offsetY: '2%' },
  hsr: { heightNum: 150, offsetY: '-2%' },
  wuwa: { heightNum: 112, offsetY: '2%' },
  arknights: { heightNum: 132, offsetY: '0%' },
};

export function BannerStage({
  pool,
  selectedPoolCount,
  paused = false,
  onOpenPools,
  onInspectCharacter,
  onPull,
}: BannerStageProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);
  const fadeTimerRef = useRef<number | null>(null);

  const pullDisabled = !pool;

  // 生成完整轮播队列（优先不同游戏、优先当期 UP 角色）
  const roster = useMemo(() => (pool ? getShowcaseRoster(pool, 24) : []), [pool]);

  // 按每组 4 人切片；当总数 > 4 且末页不足 4 人时从队首循环补齐，保持视觉均衡
  const pages = useMemo<CharacterItem[][]>(() => {
    if (roster.length === 0) return [];
    if (roster.length <= PAGE_SIZE) return [roster];

    const totalPages = Math.ceil(roster.length / PAGE_SIZE);
    const out: CharacterItem[][] = [];
    for (let p = 0; p < totalPages; p++) {
      const start = p * PAGE_SIZE;
      const slice = roster.slice(start, start + PAGE_SIZE);
      let fillIdx = 0;
      while (slice.length < PAGE_SIZE && fillIdx < roster.length) {
        const cand = roster[fillIdx];
        if (!slice.some((c) => c.id === cand.id)) {
          slice.push(cand);
        }
        fillIdx += 1;
      }
      out.push(slice);
    }
    return out;
  }, [roster]);

  const poolKey = pool ? pool.selectedPoolIds.join('|') : '';

  // 切换卡池时复位到第 1 页
  useEffect(() => {
    if (fadeTimerRef.current) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    setPageIndex(0);
    setIsFading(false);
    setHoveredId(null);
  }, [poolKey]);

  const safePageIndex = pages.length > 0 ? pageIndex % pages.length : 0;
  const visibleChars = pages[safePageIndex] ?? [];
  const hasCarousel = pages.length > 1;

  // 提前静默预加载下一页 4 位角色的 stage 立绘，确保淡入时无闪烁
  useEffect(() => {
    if (!hasCarousel) return;
    const nextPage = pages[(safePageIndex + 1) % pages.length] ?? [];
    for (const ch of nextPage) {
      const preload = new Image();
      preload.referrerPolicy = 'no-referrer';
      preload.src = getOptimizedArtUrl(ch.image, 'stage');
    }
  }, [hasCarousel, pages, safePageIndex]);

  const switchToPage = useCallback(
    (targetIdx: number) => {
      if (pages.length <= 1) return;
      const normalized = ((targetIdx % pages.length) + pages.length) % pages.length;
      if (normalized === safePageIndex) return;

      if (fadeTimerRef.current) {
        window.clearTimeout(fadeTimerRef.current);
      }
      setIsFading(true);
      fadeTimerRef.current = window.setTimeout(() => {
        setPageIndex(normalized);
        setHoveredId(null);
        setIsFading(false);
        fadeTimerRef.current = null;
      }, FADE_DURATION_MS);
    },
    [pages.length, safePageIndex],
  );

  // 超过 4 人时自动淡入淡出轮播（悬停或弹窗开启时自动暂停）
  useEffect(() => {
    if (!hasCarousel || paused || hoveredId !== null) return;
    const timer = window.setInterval(() => {
      switchToPage(safePageIndex + 1);
    }, CAROUSEL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [hasCarousel, paused, hoveredId, safePageIndex, switchToPage]);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  return (
    <section className="relative flex flex-1 flex-col justify-between gap-4">
      {/* 无框群像合绘主舞台 */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-visible">
        {!pool ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-slate-400">
              <Layers className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-black text-slate-200">未选择卡池</h2>
          </div>
        ) : (
          <div className="relative flex w-full flex-col items-center justify-center">
            {/* 统一星海底座氛围光 */}
            <div
              className="pointer-events-none absolute bottom-6 left-1/2 h-44 w-[82%] -translate-x-1/2 rounded-full blur-[95px] opacity-30"
              style={{
                background: `linear-gradient(90deg, ${pool.accentColors[0]}, #fbbf24, ${pool.accentColors[1]})`,
              }}
            />

            {/* 无框合并群像排布（带平滑淡入淡出轮播过渡） */}
            <div
              className={`relative z-10 flex w-full flex-wrap items-end justify-center gap-y-6 transition-all duration-350 ease-out md:flex-nowrap ${
                isFading ? 'scale-[0.985] opacity-0' : 'scale-100 opacity-100'
              }`}
            >
              {visibleChars.map((ch) => {
                const theme = getRarityTheme(ch.nativeRarityNum);
                const game = GAME_MAP[ch.gameId];
                const artTune = GAME_ART_STYLE[ch.gameId];
                const isUp =
                  pool.displayFeatured5Ids.includes(ch.id) ||
                  pool.displayFeatured4Ids.includes(ch.id);
                const isHovered = hoveredId === ch.id;
                const isDimmed = hoveredId !== null && hoveredId !== ch.id;

                return (
                  <button
                    key={ch.id}
                    type="button"
                    onMouseEnter={() => setHoveredId(ch.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(ch.id)}
                    onBlur={() => setHoveredId(null)}
                    onClick={() => onInspectCharacter(ch)}
                    className={`group relative flex h-[340px] w-[46%] cursor-pointer flex-col items-center justify-end overflow-visible bg-transparent text-center transition-all duration-300 focus:outline-none sm:h-[420px] md:h-[480px] md:w-[25%] lg:h-[520px] ${
                      isHovered ? 'z-30 scale-[1.06]' : 'z-10'
                    } ${isDimmed ? 'opacity-65 saturate-75' : 'opacity-100'}`}
                  >
                    {/* 角色背后按稀有度着色的柔和星辉光晕 */}
                    <div
                      className={`pointer-events-none absolute bottom-14 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-[70px] transition-opacity duration-300 ${
                        isHovered ? 'opacity-55' : 'opacity-25'
                      }`}
                      style={{
                        background: `radial-gradient(circle, ${theme.primary}, ${theme.secondary} 65%, transparent 100%)`,
                      }}
                    />

                    {/* 透明立绘主体（无框、统一视觉高度、四周椭圆柔和羽化消除接缝） */}
                    <div
                      className="pointer-events-none absolute inset-x-[-22%] top-0 bottom-8 flex items-center justify-center overflow-hidden"
                      style={{
                        WebkitMaskImage:
                          'radial-gradient(ellipse 56% 58% at 50% 45%, black 52%, rgba(0,0,0,0.6) 72%, transparent 98%)',
                        maskImage:
                          'radial-gradient(ellipse 56% 58% at 50% 45%, black 52%, rgba(0,0,0,0.6) 72%, transparent 98%)',
                      }}
                    >
                      <img
                        src={getOptimizedArtUrl(ch.image, 'stage')}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const el = e.currentTarget;
                          if (el.dataset.fallbackTried !== '1') {
                            el.dataset.fallbackTried = '1';
                            el.src = ch.image;
                          }
                        }}
                        style={{
                          height: `${Math.round(artTune.heightNum * (ch.artScale ?? 1))}%`,
                          transform: `translateY(${artTune.offsetY})`,
                        }}
                        className="max-w-none w-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)] transition-transform duration-300"
                      />
                    </div>

                    {/* 脚下极简无框文字：真实星级 + 角色名 + UP */}
                    <div className="relative z-20 flex flex-col items-center pb-1">
                      <div
                        className={`text-xs tracking-[0.18em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] ${theme.textClass}`}
                      >
                        {'★'.repeat(ch.nativeRarityNum)}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="text-lg font-black tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-xl">
                          {ch.name}
                        </span>
                        {isUp && (
                          <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-black leading-none text-slate-950 shadow">
                            UP
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-slate-300/85 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                        {game.name}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 底部操作区：可选轮播指示器 + 小号「卡池」按钮 + 单抽/十连 */}
      <div className="relative z-30 flex flex-col items-center gap-2.5 pb-2">
        {hasCarousel && (
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/60 px-2.5 py-1 backdrop-blur-md">
            <button
              type="button"
              aria-label="上一组角色"
              onClick={() => switchToPage(safePageIndex - 1)}
              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-1.5">
              {pages.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`切换到第 ${idx + 1} 组`}
                  onClick={() => switchToPage(idx)}
                  className={`h-1.5 cursor-pointer rounded-full transition-all ${
                    idx === safePageIndex
                      ? 'w-5 bg-amber-300'
                      : 'w-1.5 bg-slate-500/70 hover:bg-slate-300'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              aria-label="下一组角色"
              onClick={() => switchToPage(safePageIndex + 1)}
              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenPools}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-slate-900/80 px-4 py-1.5 text-xs font-semibold text-slate-200 shadow-md backdrop-blur-md transition hover:border-sky-400/60 hover:bg-slate-800/90 hover:text-white active:scale-95"
        >
          <Layers className="h-3.5 w-3.5 text-sky-300" />
          <span>卡池</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 tabular-nums">
            {selectedPoolCount}
          </span>
        </button>

        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            disabled={pullDisabled}
            onClick={() => onPull(1)}
            className="flex min-w-[148px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-sky-300/45 bg-slate-900/90 px-7 py-3.5 text-sm font-bold text-sky-100 shadow-lg backdrop-blur-md transition hover:-translate-y-0.5 hover:border-sky-300/80 hover:bg-sky-950/70 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
          >
            <Star className="h-4 w-4 text-sky-300" />
            <span>单抽 ×1</span>
          </button>

          <button
            type="button"
            disabled={pullDisabled}
            onClick={() => onPull(10)}
            className="group relative flex min-w-[176px] cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border border-amber-300/85 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-400 px-9 py-3.5 text-sm font-black text-slate-950 shadow-[0_0_32px_rgba(251,191,36,0.42)] transition hover:-translate-y-0.5 hover:shadow-[0_0_46px_rgba(251,191,36,0.65)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:translate-y-0"
          >
            {!pullDisabled && (
              <div className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
            )}
            <Sparkles className="relative z-10 h-4 w-4" />
            <span className="relative z-10">十连 ×10</span>
          </button>
        </div>
      </div>
    </section>
  );
}
