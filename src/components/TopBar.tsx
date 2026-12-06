import { History, RotateCw, Settings, Store, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  tickets: number;
  muted: boolean;
  showLandscapeToggle?: boolean;
  isLandscapeActive?: boolean;
  compactLandscape?: boolean;
  onToggleLandscape?: () => void;
  onOpenShop: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export function TopBar({
  tickets,
  muted,
  showLandscapeToggle = false,
  isLandscapeActive = false,
  compactLandscape = false,
  onToggleLandscape,
  onOpenShop,
  onOpenHistory,
  onOpenSettings,
  onToggleMute,
}: TopBarProps) {
  return (
    <header className="relative z-20 border-b border-white/10 bg-slate-950/65 backdrop-blur-xl">
      <div
        className={`mx-auto flex max-w-[1440px] items-center justify-between gap-1.5 sm:gap-2 md:px-6 ${
          compactLandscape ? 'px-4 py-1.5' : 'px-3 py-2.5 sm:px-4 sm:py-3'
        }`}
      >
        <h1
          className={`shrink-0 font-black tracking-widest text-white ${
            compactLandscape ? 'text-base' : 'text-lg sm:text-xl md:text-2xl'
          }`}
        >
          抽卡
        </h1>

        <div className="flex items-center gap-1 sm:gap-2 md:gap-2.5">
          {/* 当前抽数 */}
          <div
            className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-400/30 bg-slate-900/85 sm:gap-1.5 ${
              compactLandscape ? 'px-2.5 py-1' : 'px-2.5 py-1 sm:px-3.5 sm:py-1.5'
            }`}
          >
            <span className="text-xs text-amber-300">✦</span>
            <span className="text-xs font-bold text-amber-100 tabular-nums sm:text-sm">
              {tickets.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400">抽</span>
          </div>

          {/* 商店 */}
          <button
            type="button"
            onClick={onOpenShop}
            className={`flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-purple-400/35 bg-purple-500/15 text-xs font-semibold text-purple-100 transition hover:border-purple-300/60 hover:bg-purple-500/25 active:scale-95 sm:gap-1.5 ${
              compactLandscape ? 'px-3 py-1' : 'px-2.5 py-1.5 sm:px-3.5'
            }`}
          >
            <Store
              className={`h-3.5 w-3.5 text-purple-300 ${compactLandscape ? '' : 'hidden sm:block'}`}
            />
            <span>商店</span>
          </button>

          {/* 历史记录 */}
          <button
            type="button"
            onClick={onOpenHistory}
            className={`flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 transition hover:border-sky-400/40 hover:bg-sky-400/15 active:scale-95 sm:gap-1.5 ${
              compactLandscape ? 'px-3 py-1' : 'px-2.5 py-1.5 sm:px-3.5'
            }`}
          >
            <History
              className={`h-3.5 w-3.5 text-sky-300 ${compactLandscape ? '' : 'hidden sm:block'}`}
            />
            {compactLandscape ? (
              <span>历史记录</span>
            ) : (
              <>
                <span className="sm:hidden">记录</span>
                <span className="hidden sm:inline">历史记录</span>
              </>
            )}
          </button>

          {/* 设置 */}
          <button
            type="button"
            onClick={onOpenSettings}
            className={`flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/45 hover:bg-amber-400/15 active:scale-95 sm:gap-1.5 ${
              compactLandscape ? 'px-3 py-1' : 'px-2.5 py-1.5 sm:px-3.5'
            }`}
          >
            <Settings
              className={`h-3.5 w-3.5 text-amber-300 ${compactLandscape ? '' : 'hidden sm:block'}`}
            />
            <span>设置</span>
          </button>

          {/* 移动端横竖屏便捷切换按钮（桌面端不显示） */}
          {showLandscapeToggle && onToggleLandscape && (
            <button
              type="button"
              onClick={onToggleLandscape}
              aria-label={isLandscapeActive ? '退出横屏' : '切换横屏'}
              title={isLandscapeActive ? '退出横屏' : '切换横屏'}
              className={`flex shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-full border text-xs font-semibold transition active:scale-95 ${
                isLandscapeActive
                  ? 'border-sky-400/50 bg-sky-500/20 px-2.5 py-1 text-sky-100 hover:bg-sky-500/30'
                  : compactLandscape
                    ? 'border-white/15 bg-white/5 px-2.5 py-1 text-slate-200 hover:border-sky-400/45 hover:bg-sky-400/15'
                    : 'h-8 w-8 border-sky-400/35 bg-sky-500/15 text-sky-200 hover:border-sky-300/60 hover:bg-sky-500/25'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              {(isLandscapeActive || compactLandscape) && (
                <span>{isLandscapeActive ? '竖屏' : '全屏'}</span>
              )}
            </button>
          )}

          {/* 静音快捷开关 */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '开启音效' : '静音'}
            className={`flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition hover:border-white/30 hover:bg-white/10 active:scale-95 ${
              compactLandscape ? 'h-7 w-7' : 'h-8 w-8'
            }`}
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-rose-300" />
            ) : (
              <Volume2 className="h-4 w-4 text-sky-300" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
