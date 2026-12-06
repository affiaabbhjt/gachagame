import { ArrowLeft, Image as ImageIcon, RotateCw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GAME_MAP } from '../data/games';
import { getRarityTheme } from '../data/rarityTheme';
import { soundEngine } from '../engine/soundEngine';
import type { PullBatchResult, PullResultItem } from '../types/gacha';
import { CharacterLightbox } from './CharacterLightbox';
import { CharacterVisual } from './CharacterVisual';

interface SummaryGridProps {
  batch: PullBatchResult;
  compactLandscape?: boolean;
  isSimulatedLandscape?: boolean;
  onClose: () => void;
  onPullAgain: (count: 1 | 10) => void;
  onGeneratePoster: () => void;
  generatingPoster: boolean;
}

export function SummaryGrid({
  batch,
  compactLandscape = false,
  isSimulatedLandscape = false,
  onClose,
  onPullAgain,
  onGeneratePoster,
  generatingPoster,
}: SummaryGridProps) {
  const [selected, setSelected] = useState<PullResultItem | null>(null);
  const fiveCount = batch.items.filter((i) => i.character.rarity === 5).length;
  const fourCount = batch.items.filter((i) => i.character.rarity === 4).length;

  useEffect(() => {
    soundEngine.playSummaryChime(batch.maxRarity);
  }, [batch.maxRarity, batch.timestamp]);

  return (
    <div
      className={`fixed inset-0 z-40 flex flex-col overflow-y-auto bg-slate-950/90 backdrop-blur-xl ${
        compactLandscape ? 'px-4 py-3' : 'px-4 py-5 sm:py-6 md:px-8'
      }`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between">
        {/* 顶部结算标题 */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className={`text-amber-300 ${compactLandscape ? 'h-4 w-4' : 'h-5 w-5'}`} />
              <h2
                className={`font-black text-white ${
                  compactLandscape ? 'text-base' : 'text-xl md:text-2xl'
                }`}
              >
                {batch.items.length === 10 ? '十连结果' : '单抽结果'}
              </h2>
              {batch.isFakePurpleToGold && (
                <span className="rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-200">
                  紫变金
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {batch.poolTitle} ·{' '}
              <strong className="text-amber-300">{fiveCount} 金</strong> /{' '}
              <strong className="text-purple-300">{fourCount} 紫</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 text-xs font-bold text-slate-200 transition hover:bg-white/15 ${
              compactLandscape ? 'px-3 py-1.5' : 'px-4 py-2'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回
          </button>
        </div>

        {/* 卡片展示网格 */}
        <div
          className={`grid ${
            compactLandscape
              ? batch.items.length === 1
                ? 'mx-auto my-2 w-44 grid-cols-1 gap-2'
                : 'my-2.5 grid-cols-5 gap-2'
              : batch.items.length === 1
                ? 'mx-auto my-6 w-full max-w-xs grid-cols-1 gap-3'
                : 'my-5 grid-cols-2 gap-3 sm:my-6 sm:grid-cols-3 md:grid-cols-5'
          }`}
        >
          {batch.items.map((item, idx) => {
            const ch = item.character;
            const game = GAME_MAP[ch.gameId];
            const theme = getRarityTheme(ch.nativeRarityNum);
            const borderCls = `${theme.borderClass} ${theme.cardShadowClass}`;

            return (
              <button
                key={item.uid}
                type="button"
                onClick={() => setSelected(item)}
                style={{ animationDelay: `${idx * 55}ms` }}
                className={`animate-card-pop group relative cursor-pointer overflow-hidden rounded-2xl border bg-slate-900/90 text-left transition hover:-translate-y-1.5 ${borderCls}`}
              >
                <CharacterVisual
                  character={ch}
                  size={batch.items.length === 1 && !compactLandscape ? 'lg' : 'md'}
                  className={
                    compactLandscape
                      ? batch.items.length === 1
                        ? 'h-52 w-full'
                        : 'h-28 w-full'
                      : batch.items.length === 1
                        ? 'h-80 w-full sm:h-96'
                        : 'h-48 w-full sm:h-56'
                  }
                />

                {ch.rarity === 5 && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="animate-shimmer h-full w-1/3 bg-gradient-to-r from-transparent via-amber-200/30 to-transparent" />
                  </div>
                )}

                {item.isNew && (
                  <span className="absolute top-2 right-2 z-20 rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950 shadow">
                    NEW
                  </span>
                )}

                <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950 via-slate-950/92 to-transparent p-3 pt-12">
                  <div
                    className={`text-xs leading-none ${
                      ch.nativeRarityNum === 6
                        ? 'text-orange-300'
                        : ch.nativeRarityNum === 5
                          ? 'text-amber-300'
                          : ch.nativeRarityNum === 4
                            ? 'text-purple-300'
                            : 'text-sky-300'
                    }`}
                  >
                    {'★'.repeat(ch.nativeRarityNum)}
                  </div>
                  <div className="mt-1 truncate text-sm font-extrabold text-white">{ch.name}</div>
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="truncate">{ch.title || ch.elementOrClass}</span>
                    {ch.rarity === 5 && (
                      <span className="shrink-0 font-bold text-amber-300">
                        {item.isLost5050 ? '歪' : item.isFeatured ? 'UP' : `${item.pityUsed5}抽`}
                      </span>
                    )}
                    {ch.rarity < 5 && (
                      <span className="ml-1 shrink-0 truncate max-w-[96px]" style={{ color: game.accentColor }}>
                        {game.name}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* 底部操作栏 */}
        <div
          className={`flex shrink-0 flex-wrap items-center justify-center gap-2.5 ${
            compactLandscape ? 'pb-0.5' : 'gap-3 pb-2'
          }`}
        >
          <button
            type="button"
            disabled={generatingPoster}
            onClick={onGeneratePoster}
            className={`flex cursor-pointer items-center gap-2 border border-sky-400/50 bg-sky-500/15 font-bold text-sky-100 transition hover:bg-sky-500/25 active:scale-95 disabled:opacity-60 ${
              compactLandscape ? 'rounded-xl px-4 py-2 text-xs' : 'rounded-2xl px-5 py-3 text-sm'
            }`}
          >
            <ImageIcon className="h-4 w-4 text-sky-300" />
            {generatingPoster ? '正在渲染战绩海报…' : '生成战绩分享图'}
          </button>

          <button
            type="button"
            onClick={() => onPullAgain(batch.items.length === 10 ? 10 : 1)}
            className={`flex cursor-pointer items-center gap-2 border border-amber-300/80 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-400 font-black text-slate-950 shadow-[0_0_28px_rgba(251,191,36,0.35)] transition hover:-translate-y-0.5 active:scale-95 ${
              compactLandscape ? 'rounded-xl px-5 py-2 text-xs' : 'rounded-2xl px-7 py-3 text-sm'
            }`}
          >
            <RotateCw className="h-4 w-4" />
            {batch.items.length === 10 ? '再来十连 ×10' : '再来单抽 ×1'}
          </button>
        </div>
      </div>

      {/* 单张结果完整大图预览 */}
      <CharacterLightbox
        character={selected?.character ?? null}
        compactLandscape={compactLandscape}
        isSimulatedLandscape={isSimulatedLandscape}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
