import { useEffect, useState } from 'react';
import { GAME_MAP } from '../data/games';
import { getRarityTheme } from '../data/rarityTheme';
import { getOptimizedArtUrl } from '../engine/imageUrl';
import type { CharacterItem } from '../types/gacha';

interface CharacterVisualProps {
  character: CharacterItem;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showBadge?: boolean;
}

export function CharacterVisual({
  character,
  className = '',
  size = 'md',
  showBadge = true,
}: CharacterVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [fallbackLevel, setFallbackLevel] = useState(0);

  useEffect(() => {
    setImgFailed(false);
    setFallbackLevel(0);
  }, [character.id, character.image, character.remoteImage]);

  const rawPrimary = character.image || character.remoteImage || '';
  const optimizedSrc = getOptimizedArtUrl(rawPrimary, size === 'lg' ? 'stage' : 'thumb');
  const activeSrc = fallbackLevel === 0 ? optimizedSrc : rawPrimary;
  const game = GAME_MAP[character.gameId];
  const theme = getRarityTheme(character.nativeRarityNum);
  const c1 = theme.primary;
  const c2 = theme.secondary;

  const handleImageError = () => {
    if (fallbackLevel === 0 && rawPrimary && optimizedSrc !== rawPrimary) {
      setFallbackLevel(1);
    } else {
      setImgFailed(true);
    }
  };

  const glyphSize =
    size === 'lg' ? 'text-7xl md:text-8xl' : size === 'sm' ? 'text-3xl' : 'text-5xl';

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 34%, ${c1}36 0%, #090e22 66%, ${c2}30 100%)`,
      }}
    >
      {/* 优先尝试渲染真实立绘（本地优先 + 外链兼容） */}
      {!imgFailed && activeSrc ? (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
          <div
            className="pointer-events-none absolute h-44 w-44 rounded-full blur-3xl opacity-35"
            style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}
          />
          <img
            src={activeSrc}
            alt={character.name}
            referrerPolicy="no-referrer"
            onError={handleImageError}
            className={
              character.itemType === 'weapon' || character.itemType === 'lightcone'
                ? 'relative z-10 h-full w-full object-contain p-4 pb-12 transition-transform duration-500 group-hover:scale-105'
                : 'relative z-10 h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]'
            }
          />
        </div>
      ) : (
        /* 零破图降级卡面：颜色严格按稀有度划分 */
        <div
          className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden ${
            size === 'sm' ? 'pb-10' : size === 'lg' ? 'pb-20' : 'pb-12'
          }`}
        >
          <svg
            viewBox="0 0 240 240"
            className="pointer-events-none absolute inset-0 m-auto h-[76%] w-[76%] -translate-y-4 opacity-45"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`grad-${character.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={c1} />
                <stop offset="100%" stopColor={c2} />
              </linearGradient>
            </defs>
            <circle
              cx="120"
              cy="120"
              r="92"
              fill="none"
              stroke={`url(#grad-${character.id})`}
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />
            <circle
              cx="120"
              cy="120"
              r="68"
              fill="none"
              stroke={`url(#grad-${character.id})`}
              strokeWidth="1.5"
              opacity="0.85"
            />
            <polygon
              points="120,26 150,120 120,214 90,120"
              fill={`${c1}1c`}
              stroke={c1}
              strokeWidth="1"
              opacity="0.7"
            />
            <polygon
              points="26,120 120,90 214,120 120,150"
              fill={`${c2}18`}
              stroke={c2}
              strokeWidth="1"
              opacity="0.6"
            />
          </svg>

          <div
            className="pointer-events-none absolute h-32 w-32 rounded-full blur-3xl opacity-45"
            style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}
          />

          <span
            className={`font-display relative z-10 font-bold tracking-wider drop-shadow-[0_0_22px_rgba(255,255,255,0.45)] ${glyphSize}`}
            style={{
              backgroundImage: `linear-gradient(180deg, #ffffff 15%, ${c1} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {character.name.slice(0, 1)}
          </span>

          {size !== 'sm' && (
            <span
              className="relative z-10 mt-2 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.24em] uppercase"
              style={{
                borderColor: `${c1}55`,
                color: c1,
                backgroundColor: 'rgba(5, 8, 22, 0.58)',
              }}
            >
              {character.emblem}
            </span>
          )}
        </div>
      )}

      {/* 顶部左上角游戏名与真实星级角标 */}
      {showBadge && (
        <div className="pointer-events-none absolute top-2 left-2 z-20 flex max-w-[calc(100%-1rem)] items-center gap-1 rounded-md border border-white/15 bg-slate-950/80 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-md">
          <span className="truncate text-slate-200">{game.name}</span>
          <span className="shrink-0 text-slate-500">·</span>
          <span className={`shrink-0 ${theme.textClass}`}>{character.nativeRarity}</span>
        </div>
      )}
    </div>
  );
}
