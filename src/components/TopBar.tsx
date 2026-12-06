import { History, Settings, Store, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  tickets: number;
  muted: boolean;
  onOpenShop: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export function TopBar({
  tickets,
  muted,
  onOpenShop,
  onOpenHistory,
  onOpenSettings,
  onToggleMute,
}: TopBarProps) {
  return (
    <header className="relative z-20 border-b border-white/10 bg-slate-950/65 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <h1 className="bg-gradient-to-r from-amber-200 via-white to-sky-200 bg-clip-text text-xl font-black tracking-widest text-transparent md:text-2xl">
          抽卡
        </h1>

        <div className="flex flex-wrap items-center gap-2 md:gap-2.5">
          {/* 当前抽数 */}
          <div className="flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-slate-900/85 px-3.5 py-1.5 shadow-inner">
            <span className="text-xs text-amber-300">✦</span>
            <span className="text-sm font-bold text-amber-100 tabular-nums">
              {tickets.toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-400">抽</span>
          </div>

          {/* 商店 */}
          <button
            type="button"
            onClick={onOpenShop}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-purple-400/35 bg-purple-500/15 px-3.5 py-1.5 text-xs font-semibold text-purple-100 transition hover:border-purple-300/60 hover:bg-purple-500/25 active:scale-95"
          >
            <Store className="h-3.5 w-3.5 text-purple-300" />
            <span>商店</span>
          </button>

          {/* 历史记录 */}
          <button
            type="button"
            onClick={onOpenHistory}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400/40 hover:bg-sky-400/15 active:scale-95"
          >
            <History className="h-3.5 w-3.5 text-sky-300" />
            <span>历史记录</span>
          </button>

          {/* 设置 */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/45 hover:bg-amber-400/15 active:scale-95"
          >
            <Settings className="h-3.5 w-3.5 text-amber-300" />
            <span>设置</span>
          </button>

          {/* 静音快捷开关 */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '开启音效' : '静音'}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition hover:border-white/30 hover:bg-white/10 active:scale-95"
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
