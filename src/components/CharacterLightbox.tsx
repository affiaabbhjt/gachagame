import { Eye, EyeOff, Loader2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { GAME_MAP } from '../data/games';
import { getRarityTheme } from '../data/rarityTheme';
import { getOptimizedArtUrl } from '../engine/imageUrl';
import type { CharacterItem } from '../types/gacha';

interface CharacterLightboxProps {
  character: CharacterItem | null;
  compactLandscape?: boolean;
  isSimulatedLandscape?: boolean;
  onClose: () => void;
}

export function CharacterLightbox({
  character,
  compactLandscape = false,
  isSimulatedLandscape = false,
  onClose,
}: CharacterLightboxProps) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [showInfo, setShowInfo] = useState(true);
  const [dragging, setDragging] = useState(false);

  // 渐进式双层加载：优先秒显已缓存的 stage 预览图，后台静默升级到 full 高清大图
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [fullLoaded, setFullLoaded] = useState(false);
  const [fullSrc, setFullSrc] = useState('');
  const [previewSrc, setPreviewSrc] = useState('');

  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setShowInfo(true);
    setPreviewLoaded(false);
    setFullLoaded(false);

    if (character) {
      setPreviewSrc(getOptimizedArtUrl(character.image, 'stage'));
      setFullSrc(getOptimizedArtUrl(character.image, 'full'));
    } else {
      setPreviewSrc('');
      setFullSrc('');
    }
  }, [character]);

  useEffect(() => {
    if (!character) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [character, onClose]);

  if (!character) return null;

  const game = GAME_MAP[character.gameId];
  const theme = getRarityTheme(character.nativeRarityNum);

  const clampScale = (next: number) => Math.min(3, Math.max(0.75, Math.round(next * 100) / 100));

  const handleReset = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setScale((prev) => {
      const next = clampScale(prev + delta);
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (scale <= 1) return;
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const rawDx = e.clientX - dragStartRef.current.x;
    const rawDy = e.clientY - dragStartRef.current.y;
    const dx = isSimulatedLandscape ? rawDy : rawDx;
    const dy = isSimulatedLandscape ? -rawDx : rawDy;
    setOffset({
      x: dragStartRef.current.ox + dx,
      y: dragStartRef.current.oy + dy,
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const imgTransformStyle = {
    transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex flex-col items-center justify-center overflow-hidden bg-slate-950/94 backdrop-blur-xl select-none"
      onClick={onClose}
      onWheel={handleWheel}
    >
      {/* 稀有度氛围径向背景 */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${theme.primary}55, ${theme.secondary}18 45%, transparent 75%)`,
        }}
      />

      {/* 左上角：高清加载状态微标（仅在高清原图尚未加载完时显示） */}
      {!fullLoaded && previewLoaded && (
        <div className="pointer-events-none absolute top-4 left-4 z-30 flex items-center gap-2 rounded-full border border-white/15 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
          <span>加载高清大图…</span>
        </div>
      )}

      {/* 右上角控制工具栏 */}
      <div
        className="absolute top-3 right-3 z-30 flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-900/80 px-2.5 py-1.5 backdrop-blur-md sm:top-4 sm:right-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          title="缩小"
          onClick={() =>
            setScale((s) => {
              const next = clampScale(s - 0.25);
              if (next <= 1) setOffset({ x: 0, y: 0 });
              return next;
            })
          }
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <ZoomOut className="h-4 w-4" />
        </button>

        <button
          type="button"
          title="重置缩放"
          onClick={handleReset}
          className="min-w-[46px] cursor-pointer rounded-full px-1.5 py-0.5 text-center text-xs font-bold text-slate-200 tabular-nums hover:bg-white/10"
        >
          {Math.round(scale * 100)}%
        </button>

        <button
          type="button"
          title="放大"
          onClick={() => setScale((s) => clampScale(s + 0.25))}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <ZoomIn className="h-4 w-4" />
        </button>

        {scale !== 1 && (
          <button
            type="button"
            title="还原"
            onClick={handleReset}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}

        <div className="mx-0.5 h-4 w-px bg-white/15" />

        <button
          type="button"
          title={showInfo ? '隐藏文字' : '显示信息'}
          onClick={() => setShowInfo((v) => !v)}
          className="flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
        >
          {showInfo ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{showInfo ? '隐藏文字' : '显示信息'}</span>
        </button>

        <button
          type="button"
          aria-label="关闭大图预览"
          onClick={onClose}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 居中完整高清原图（先秒显已缓存的 stage 图，再无闪烁无缝升级为 full 高清图） */}
      <div
        className={`relative z-10 flex h-full w-full items-center justify-center p-4 sm:p-8 ${
          scale > 1 ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          if (scale === 1) {
            setScale(1.5);
          } else if (!dragging) {
            handleReset();
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {/* 首次完全未缓存时的中央加载提示 */}
        {!previewLoaded && !fullLoaded && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-9 w-9 animate-spin text-amber-300" />
            <span className="text-xs font-semibold tracking-wider text-slate-300">
              立绘加载中…
            </span>
          </div>
        )}

        {/* 铺底快速预览图（命中首页浏览器缓存即 0ms 瞬出） */}
        {previewSrc && !fullLoaded && (
          <img
            src={previewSrc}
            alt={character.name}
            draggable={false}
            referrerPolicy="no-referrer"
            onLoad={() => setPreviewLoaded(true)}
            onError={() => {
              if (previewSrc !== character.image) {
                setPreviewSrc(character.image);
              }
            }}
            style={imgTransformStyle}
            className={`max-h-full max-w-full object-contain drop-shadow-[0_18px_50px_rgba(0,0,0,0.75)] transition-opacity duration-200 ${
              previewLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* 高清完整大图（后台加载就绪后立即无缝切换） */}
        {fullSrc && (
          <img
            src={fullSrc}
            alt={character.name}
            draggable={false}
            referrerPolicy="no-referrer"
            onLoad={() => {
              setFullLoaded(true);
              setPreviewLoaded(true);
            }}
            onError={() => {
              if (fullSrc !== character.image) {
                setFullSrc(character.image);
              } else {
                setFullLoaded(true);
              }
            }}
            style={imgTransformStyle}
            className={`${
              fullLoaded ? 'relative opacity-100' : 'pointer-events-none absolute opacity-0'
            } max-h-full max-w-full object-contain drop-shadow-[0_18px_50px_rgba(0,0,0,0.75)] transition-transform duration-150`}
          />
        )}
      </div>

      {/* 底部极简悬浮信息与官方台词/说明栏 */}
      {showInfo && (
        <div
          className={`absolute z-20 mx-auto max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/78 backdrop-blur-xl ${
            compactLandscape
              ? 'inset-x-3 bottom-2.5 max-h-[38%] px-3.5 py-2.5'
              : 'inset-x-3 bottom-4 max-h-[42%] px-4 py-3.5 sm:inset-x-4 sm:bottom-5 sm:px-5 sm:py-4'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className={`text-xs tracking-widest sm:text-sm ${theme.textClass}`}>
                {'★'.repeat(character.nativeRarityNum)}
              </span>
              <h3 className={`font-black text-white ${compactLandscape ? 'text-base' : 'text-lg sm:text-xl'}`}>
                {character.name}
              </h3>
              {character.title && (
                <span className="text-xs font-medium text-slate-300">{character.title}</span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>{game.name}</span>
              <span className="text-slate-600">·</span>
              <span>{character.elementOrClass}</span>
            </div>
          </div>

          {character.quote && (
            <p
              className={`leading-relaxed text-slate-200 ${
                compactLandscape ? 'mt-1.5 text-xs' : 'mt-2 text-xs sm:text-sm'
              }`}
            >
              {character.itemType === 'weapon' || character.itemType === 'lightcone'
                ? character.quote
                : `“${character.quote}”`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
