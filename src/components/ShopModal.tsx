import { Clock, Gift, Store, X } from 'lucide-react';
import { COST_PER_PULL, RECHARGE_PACKS } from '../data/games';
import type { RechargePack } from '../types/gacha';

interface ShopModalProps {
  open: boolean;
  tickets: number;
  ticketFraction: number;
  totalSpentRmb: number;
  claimedFirstBonusPackIds: string[];
  freeRefillCooldownSec: number;
  compactLandscape?: boolean;
  onClose: () => void;
  onBuyPack: (pack: RechargePack) => void;
  onFreeRefill: () => void;
}

function formatPullCount(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(2).replace(/0$/, '');
}

export function ShopModal({
  open,
  tickets,
  ticketFraction,
  totalSpentRmb,
  claimedFirstBonusPackIds,
  freeRefillCooldownSec,
  compactLandscape = false,
  onClose,
  onBuyPack,
  onFreeRefill,
}: ShopModalProps) {
  if (!open) return null;

  const remainderUnits = Math.round(ticketFraction * COST_PER_PULL);
  const inCooldown = freeRefillCooldownSec > 0;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md ${
        compactLandscape ? 'p-2' : 'p-3 sm:p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`glass-panel relative flex max-h-full w-full max-w-3xl flex-col overflow-hidden border border-amber-400/30 ${
          compactLandscape ? 'rounded-2xl' : 'rounded-3xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex shrink-0 items-center justify-between border-b border-white/10 ${
            compactLandscape ? 'px-4 py-1.5' : 'px-4 py-3.5 sm:px-6 sm:py-4'
          }`}
        >
          <div className="flex items-center gap-2">
            <Store className={`text-amber-300 ${compactLandscape ? 'h-4 w-4' : 'h-5 w-5'}`} />
            <h2 className={`font-black text-white ${compactLandscape ? 'text-sm' : 'text-lg'}`}>
              商店
            </h2>
          </div>
          <button
            type="button"
            aria-label="关闭商店"
            onClick={onClose}
            className={`flex cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 ${
              compactLandscape ? 'h-7 w-7' : 'h-8 w-8'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/75 text-xs ${
            compactLandscape ? 'px-4 py-1.5' : 'px-4 py-2.5 sm:px-6 sm:py-3.5'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-300">
            <div>
              余额：
              <strong className="ml-1 text-sm font-black text-amber-200 tabular-nums">
                {tickets.toLocaleString()} 抽
              </strong>
              {remainderUnits > 0 && (
                <span className="ml-1.5 text-[11px] text-slate-400 tabular-nums">
                  (余 {remainderUnits}/{COST_PER_PULL} 点数)
                </span>
              )}
            </div>
            <div>
              累计：
              <strong className="ml-1 text-sm font-black text-rose-300 tabular-nums">
                ¥{totalSpentRmb.toLocaleString()}
              </strong>
            </div>
          </div>

          <button
            type="button"
            disabled={inCooldown}
            onClick={onFreeRefill}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/20 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-95 disabled:cursor-not-allowed disabled:border-white/15 disabled:bg-white/5 disabled:text-slate-400 ${
              compactLandscape ? 'px-3 py-1' : 'px-3.5 py-1.5 sm:px-4'
            }`}
          >
            {inCooldown ? (
              <>
                <Clock className="h-3.5 w-3.5" />
                <span>免费领 50 抽 ({freeRefillCooldownSec}s)</span>
              </>
            ) : (
              <>
                <Gift className="h-3.5 w-3.5 text-emerald-300" />
                <span>免费领 50 抽</span>
              </>
            )}
          </button>
        </div>

        {/* 统一 160/抽 标准的 6 档充值：外层独立滚动容器防止 Safari/移动端压缩行高裁切文字 */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div
            className={
              compactLandscape
                ? 'grid grid-cols-3 gap-2 p-2.5'
                : 'grid grid-cols-2 gap-2.5 p-3.5 sm:gap-3 sm:p-6 md:grid-cols-3'
            }
          >
            {RECHARGE_PACKS.map((pack) => {
              const hasFirstBonus = !claimedFirstBonusPackIds.includes(pack.id);
              const currencyAmount = hasFirstBonus
                ? pack.firstBonusCurrency
                : pack.normalCurrency;
              const exactPulls = currencyAmount / COST_PER_PULL;

              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => onBuyPack(pack)}
                  className={`group flex cursor-pointer flex-col justify-between rounded-2xl border border-white/15 bg-slate-900/80 text-left transition hover:-translate-y-0.5 hover:border-amber-300/60 hover:bg-slate-900 active:scale-95 ${
                    compactLandscape ? 'p-2.5' : 'p-3 sm:p-4'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <div
                        className={`flex shrink-0 items-center justify-center rounded-xl border font-black ${
                          compactLandscape
                            ? 'h-7 w-7 text-sm'
                            : 'h-8 w-8 text-base sm:h-10 sm:w-10 sm:text-lg'
                        }`}
                        style={{
                          borderColor: `${pack.accent}66`,
                          backgroundColor: `${pack.accent}1f`,
                          color: pack.accent,
                        }}
                      >
                        ✦
                      </div>

                      {hasFirstBonus && (
                        <span className="shrink-0 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 px-2 py-0.5 text-[10px] font-black leading-tight text-slate-950 shadow">
                          首充双倍
                        </span>
                      )}
                    </div>

                    <div
                      className={`font-bold leading-snug text-white ${
                        compactLandscape ? 'mt-1.5 text-xs' : 'mt-2 text-xs sm:mt-3 sm:text-sm'
                      }`}
                    >
                      {hasFirstBonus ? pack.firstLabel : pack.normalLabel}
                    </div>
                  </div>

                  <div className={compactLandscape ? 'mt-2' : 'mt-3 sm:mt-4'}>
                    <div className="flex items-baseline gap-1">
                      <span
                        className={`font-black text-amber-200 tabular-nums ${
                          compactLandscape ? 'text-lg' : 'text-xl sm:text-2xl'
                        }`}
                      >
                        +{formatPullCount(exactPulls)}
                      </span>
                      <span className="text-xs text-slate-400">抽</span>
                    </div>
                    <div
                      className={`rounded-xl bg-white/10 text-center text-xs font-extrabold text-white transition group-hover:bg-amber-400 group-hover:text-slate-950 ${
                        compactLandscape ? 'mt-1.5 py-1' : 'mt-2 py-1.5 sm:mt-2.5'
                      }`}
                    >
                      ¥{pack.rmb}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
