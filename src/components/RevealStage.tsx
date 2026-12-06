import { ChevronRight, FastForward, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GAME_MAP } from '../data/games';
import { getRarityTheme } from '../data/rarityTheme';
import { soundEngine } from '../engine/soundEngine';
import type { PullBatchResult } from '../types/gacha';
import { CharacterVisual } from './CharacterVisual';

interface RevealStageProps {
  batch: PullBatchResult;
  compactLandscape?: boolean;
  onFinish: () => void;
}

export function RevealStage({ batch, compactLandscape = false, onFinish }: RevealStageProps) {
  const [index, setIndex] = useState(0);
  const current = batch.items[index];
  const ch = current.character;
  const game = GAME_MAP[ch.gameId];

  useEffect(() => {
    soundEngine.playReveal(ch.rarity);
  }, [index, ch.rarity]);

  const handleNext = () => {
    if (index + 1 < batch.items.length) {
      setIndex((i) => i + 1);
    } else {
      onFinish();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
        e.preventDefault();
        if (index + 1 < batch.items.length) {
          setIndex((i) => i + 1);
        } else {
          onFinish();
        }
      } else if (e.code === 'Escape') {
        onFinish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, batch.items.length, onFinish]);

  const theme = getRarityTheme(ch.nativeRarityNum);

  const auraGradient =
    ch.nativeRarityNum === 6
      ? 'radial-gradient(circle at 50% 45%, rgba(251, 146, 60, 0.36), rgba(194, 65, 12, 0.14) 45%, rgba(4, 6, 16, 0.96) 78%)'
      : ch.nativeRarityNum === 5
        ? 'radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.36), rgba(180, 83, 9, 0.14) 45%, rgba(4, 6, 16, 0.96) 78%)'
        : ch.nativeRarityNum === 4
          ? 'radial-gradient(circle at 50% 45%, rgba(192, 132, 252, 0.34), rgba(107, 33, 168, 0.14) 45%, rgba(4, 6, 16, 0.96) 78%)'
          : 'radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.25), rgba(30, 58, 138, 0.12) 45%, rgba(4, 6, 16, 0.96) 78%)';

  const frameBorder = `${theme.borderClass} ${theme.cardShadowClass}`;

  return (
    <div
      onClick={handleNext}
      className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-y-auto bg-[#040610] select-none ${
        compactLandscape ? 'px-5 py-10' : 'px-4 py-14'
      }`}
      style={{ backgroundImage: auraGradient }}
    >
      {/* 顶部进度与跳过栏 */}
      <div
        className={`absolute z-20 flex items-center justify-between ${
          compactLandscape ? 'top-2.5 right-4 left-4' : 'top-4 right-4 left-4 sm:top-5 sm:right-5 sm:left-5'
        }`}
      >
        <div className="rounded-full border border-white/15 bg-slate-950/65 px-3.5 py-1 text-xs font-bold text-slate-200 backdrop-blur-md">
          <span className="text-amber-300">{index + 1}</span> / {batch.items.length}
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onFinish();
          }}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/65 px-3.5 py-1 text-xs font-bold text-white backdrop-blur-md transition hover:border-amber-300 hover:bg-slate-900"
        >
          <FastForward className="h-3.5 w-3.5" />
          跳过
        </button>
      </div>

      {/* 居中立绘与角色台词演出舞台 */}
      <div
        key={current.uid}
        className={`animate-reveal-hero relative z-10 flex w-full max-w-4xl items-center ${
          compactLandscape
            ? 'flex-row gap-5'
            : 'flex-col gap-5 md:flex-row md:items-center md:gap-10'
        }`}
      >
        {/* 立绘大卡 */}
        <div
          className={`relative mx-auto shrink-0 ${
            compactLandscape ? 'w-40' : 'w-56 sm:w-72 md:w-80'
          }`}
        >
          {ch.rarity === 5 && (
            <div className="animate-pulse-aura pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-amber-400/35 via-yellow-200/20 to-orange-400/35 blur-2xl" />
          )}
          <div className={`relative overflow-hidden rounded-3xl border-2 ${frameBorder}`}>
            <CharacterVisual
              character={ch}
              size={compactLandscape ? 'md' : 'lg'}
              className={compactLandscape ? 'h-56 w-full' : 'h-72 w-full sm:h-96 md:h-[430px]'}
            />
            {ch.rarity >= 4 && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="animate-shimmer h-full w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
              </div>
            )}
          </div>
        </div>

        {/* 右侧角色信息与台词 */}
        <div
          className={`flex min-w-0 flex-1 flex-col ${
            compactLandscape
              ? 'items-start text-left'
              : 'items-center text-center md:items-start md:text-left'
          }`}
        >
          <div
            className={`flex flex-wrap items-center gap-1.5 ${
              compactLandscape ? 'justify-start' : 'justify-center md:justify-start'
            }`}
          >
            <span
              className="rounded-full border px-3 py-0.5 text-xs font-bold"
              style={{
                borderColor: `${game.accentColor}88`,
                backgroundColor: `${game.accentColor}22`,
                color: game.accentColor,
              }}
            >
              {game.name} · {ch.nativeRarity}
            </span>
            {current.isNew && (
              <span className="rounded-full bg-gradient-to-r from-amber-400 to-orange-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
                NEW 首次获得
              </span>
            )}
            {current.isFeatured && ch.rarity === 5 && (
              <span className="flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                <Sparkles className="h-3 w-3" />
                当期 UP 命中
              </span>
            )}
            {current.isLost5050 && (
              <span className="rounded-full border border-rose-400/50 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                小保底歪了 · 已触发大保底
              </span>
            )}
          </div>

          <div
            className={`${compactLandscape ? 'mt-1.5 text-base' : 'mt-3 text-2xl'} tracking-[0.2em] ${
              ch.nativeRarityNum === 6
                ? 'text-orange-300 drop-shadow-[0_0_16px_rgba(251,146,60,0.75)]'
                : ch.nativeRarityNum === 5
                  ? 'text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.75)]'
                  : ch.nativeRarityNum === 4
                    ? 'text-purple-300 drop-shadow-[0_0_12px_rgba(192,132,252,0.65)]'
                    : 'text-sky-300'
            }`}
          >
            {'★'.repeat(ch.nativeRarityNum)}
          </div>

          <h2
            className={`mt-0.5 font-black tracking-wide text-white ${
              compactLandscape ? 'text-2xl' : 'text-3xl sm:text-4xl md:text-5xl'
            }`}
          >
            {ch.name}
          </h2>
          <p className={`mt-1 font-medium text-slate-300 ${compactLandscape ? 'text-xs' : 'text-sm'}`}>
            {ch.title ? (
              <>
                {ch.title} <span className="mx-1.5 text-slate-500">·</span> {ch.elementOrClass}
              </>
            ) : (
              ch.elementOrClass
            )}
          </p>

          {ch.quote && (
            <blockquote
              className={`max-w-lg rounded-2xl border border-white/15 bg-slate-950/60 leading-relaxed text-slate-100 backdrop-blur-md ${
                compactLandscape
                  ? 'mt-2.5 max-h-24 overflow-y-auto px-3 py-2 text-xs'
                  : 'mt-4 p-3.5 text-xs sm:mt-5 sm:p-4 sm:text-sm md:text-base'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {ch.itemType === 'weapon' || ch.itemType === 'lightcone' ? ch.quote : `“${ch.quote}”`}
            </blockquote>
          )}

          {ch.rarity === 5 && (
            <div className="mt-2 text-xs font-semibold text-amber-200/90">
              本金消耗水位：第 <strong className="text-amber-300">{current.pityUsed5}</strong> 抽
            </div>
          )}
        </div>
      </div>

      {/* 底部提示 */}
      <div
        className={`absolute z-20 flex items-center gap-1.5 text-xs font-medium text-slate-300/85 ${
          compactLandscape ? 'bottom-2.5' : 'bottom-5 sm:bottom-6'
        }`}
      >
        <span>点击继续</span>
        <ChevronRight className="h-4 w-4" />
      </div>
    </div>
  );
}
