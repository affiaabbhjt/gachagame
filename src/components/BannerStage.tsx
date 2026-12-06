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
  compactLandscape?: boolean;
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
  compactLandscape = false,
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
    <section
      className={`relative flex flex-1 flex-col justify-between ${compactLandscape ? 'gap-1' : 'gap-4'}`}
    >
      {/* 无框群像合绘主舞台 */}
      <div
        className={`relative flex flex-1 flex-col items-center justify-center overflow-visible ${
          compactLandscape ? 'min-h-[195px]' : ''
        }`}
      >
        {!pool ? (
          <div
            className={`flex flex-col items-center justify-center text-center ${
              compactLandscape ? 'min-h-[175px]' : 'min-h-[360px] sm:min-h-[420px]'
            }`}
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-slate-400">
              <Layers className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-black text-slate-200">未选择卡池</h2>
          </div>
        ) : (
          <div
            className={`relative flex w-full flex-col items-center justify-center ${
              compactLandscape ? 'flex-1' : ''
            }`}
          >
            {/* 统一星海底座氛围光 */}
            <div
              className="pointer-events-none absolute bottom-6 left-1/2 h-44 w-[82%] -translate-x-1/2 rounded-full blur-[95px] opacity-30"
              style={{
                background: `linear-gradient(90deg, ${pool.accentColors[0]}, #fbbf24, ${pool.accentColors[1]})`,
              }}
            />

            {/* 无框合并群像排布（带平滑淡入淡出轮播过渡） */}
            <div
              className={`relative z-10 flex w-full justify-center transition-all duration-350 ease-out ${
                compactLandscape
                  ? 'flex-1 flex-nowrap items-stretch gap-y-0'
                  : 'flex-wrap items-end gap-y-2 sm:gap-y-5 md:flex-nowrap'
              } ${isFading ? 'scale-[0.985] opacity-0' : 'scale-100 opacity-100'}`}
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
                    className={`group relative flex cursor-pointer flex-col items-center justify-end overflow-visible bg-transparent text-center transition-all duration-300 focus:outline-none ${
                      compactLandscape
                        ? 'min-h-[195px] w-[25%]'
                        : 'h-[230px] w-[48%] sm:h-[360px] md:h-[480px] md:w-[25%] lg:h-[520px]'
                    } ${
                      isHovered ? 'z-30 scale-[1.06]' : 'z-10'
                    } ${isDimmed ? 'opacity-65 saturate-75' : 'opacity-100'}`}
                  >
                    {/* 角色背后按稀有度着色的柔和星辉光晕 */}
                    <div
                      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full transition-opacity duration-300 ${
                        compactLandscape
                          ? 'bottom-8 h-36 w-36 blur-[52px]'
                          : 'bottom-10 h-40 w-40 blur-[60px] sm:bottom-14 sm:h-56 sm:w-56 sm:blur-[70px]'
                      } ${isHovered ? 'opacity-55' : 'opacity-25'}`}
                      style={{
                        background: `radial-gradient(circle, ${theme.primary}, ${theme.secondary} 65%, transparent 100%)`,
                      }}
                    />

                    {/* 透明立绘主体（无框、统一视觉高度、四周椭圆柔和羽化消除接缝） */}
                    <div
                      className={`pointer-events-none absolute top-0 flex items-center justify-center overflow-hidden ${
                        compactLandscape
                          ? 'inset-x-[-16%] bottom-6'
                          : 'inset-x-[-14%] bottom-7 sm:inset-x-[-22%] sm:bottom-8'
                      }`}
                      style={{
                        WebkitMaskImage:
                          'radial-gradient(ellipse 52% 50% at 50% 48%, black 46%, rgba(0,0,0,0.55) 70%, transparent 97%)',
                        maskImage:
                          'radial-gradient(ellipse 52% 50% at 50% 48%, black 46%, rgba(0,0,0,0.55) 70%, transparent 97%)',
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
                    <div className="relative z-20 flex flex-col items-center pb-0.5 sm:pb-1">
                      <div
                        className={`text-xs tracking-[0.15em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:tracking-[0.18em] ${theme.textClass}`}
                      >
                        {'★'.repeat(ch.nativeRarityNum)}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className={`font-black tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] ${
                            compactLandscape ? 'text-sm' : 'text-base sm:text-xl'
                          }`}
                        >
                          {ch.name}
                        </span>
                        {isUp && (
                          <span className="rounded bg-amber-400 px-1.5 py-0.5 text-xs font-black leading-none text-slate-950 shadow">
                            UP
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-slate-300/85 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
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

      {/* 底部操作区：横屏合并为单行（左卡池 / 中轮播 / 右单抽十连），竖屏/桌面保持居中叠放 */}
      {compactLandscape ? (
        <div className="safe-pb relative z-30 flex w-full shrink-0 items-center justify-between gap-2 pb-1">
          <button
            type="button"
            onClick={onOpenPools}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-slate-900/85 px-3.5 py-1.5 text-xs font-semibold text-slate-200 shadow-md backdrop-blur-md transition hover:border-sky-400/60 hover:bg-slate-800/90 hover:text-white active:scale-95"
          >
            <Layers className="h-3.5 w-3.5 text-sky-300" />
            <span>卡池</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs font-bold text-amber-200 tabular-nums">
              {selectedPoolCount}
            </span>
          </button>

          {hasCarousel ? (
            <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/65 px-2 py-1 backdrop-blur-md">
              <button
                type="button"
                aria-label="上一组角色"
                onClick={() => switchToPage(safePageIndex - 1)}
                className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-center gap-1">
                {pages.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`切换到第 ${idx + 1} 组`}
                    onClick={() => switchToPage(idx)}
                    className={`h-1.5 cursor-pointer rounded-full transition-all ${
                      idx === safePageIndex
                        ? 'w-4 bg-amber-300'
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
          ) : (
            <div className="flex-1" />
          )}

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={pullDisabled}
              onClick={() => onPull(1)}
              className="flex min-w-[104px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-sky-300/45 bg-slate-900/90 px-3.5 py-1.5 text-xs font-bold text-sky-100 shadow-lg backdrop-blur-md transition hover:border-sky-300/80 hover:bg-sky-950/70 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Star className="h-3.5 w-3.5 text-sky-300" />
              <span>单抽 ×1</span>
            </button>

            <button
              type="button"
              disabled={pullDisabled}
              onClick={() => onPull(10)}
              className="relative flex min-w-[116px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-300/85 bg-amber-400 px-4 py-1.5 text-xs font-black text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.35)] transition hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>十连 ×10</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="safe-pb relative z-30 flex shrink-0 flex-col items-center gap-2.5 pb-2">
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
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs font-bold text-amber-200 tabular-nums">
              {selectedPoolCount}
            </span>
          </button>

          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              disabled={pullDisabled}
              onClick={() => onPull(1)}
              className="flex min-w-[136px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-sky-300/45 bg-slate-900/90 px-5 py-3 text-sm font-bold text-sky-100 shadow-lg backdrop-blur-md transition hover:-translate-y-0.5 hover:border-sky-300/80 hover:bg-sky-950/70 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 sm:min-w-[148px] sm:px-7 sm:py-3.5"
            >
              <Star className="h-4 w-4 text-sky-300" />
              <span>单抽 ×1</span>
            </button>

            <button
              type="button"
              disabled={pullDisabled}
              onClick={() => onPull(10)}
              className="relative flex min-w-[156px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-300/85 bg-amber-400 px-6 py-3 text-sm font-black text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.38)] transition hover:-translate-y-0.5 hover:bg-amber-300 hover:shadow-[0_0_36px_rgba(251,191,36,0.58)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:translate-y-0 sm:min-w-[176px] sm:px-9 sm:py-3.5"
            >
              <Sparkles className="h-4 w-4" />
              <span>十连 ×10</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
