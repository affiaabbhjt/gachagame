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
  onClose,
  onBuyPack,
  onFreeRefill,
}: ShopModalProps) {
  if (!open) return null;

  const remainderUnits = Math.round(ticketFraction * COST_PER_PULL);
  const inCooldown = freeRefillCooldownSec > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="glass-panel relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-amber-400/30"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Store className="h-5 w-5 text-amber-300" />
            <h2 className="text-lg font-black text-white">商店</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-900/75 px-6 py-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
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
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-4 py-1.5 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-95 disabled:cursor-not-allowed disabled:border-white/15 disabled:bg-white/5 disabled:text-slate-400"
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

        {/* 统一 160/抽 标准的 6 档充值 */}
        <div className="grid grid-cols-1 gap-3 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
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
                className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-slate-900/80 p-4 text-left transition hover:-translate-y-1 hover:border-amber-300/60 hover:bg-slate-900 active:scale-95"
              >
                {hasFirstBonus && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow">
                    首充双倍
                  </span>
                )}

                <div>
                  <div
                    className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border text-lg font-black"
                    style={{
                      borderColor: `${pack.accent}66`,
                      backgroundColor: `${pack.accent}1f`,
                      color: pack.accent,
                    }}
                  >
                    ✦
                  </div>
                  <div className="text-sm font-bold text-white">
                    {hasFirstBonus ? pack.firstLabel : pack.normalLabel}
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-amber-200 tabular-nums">
                      +{formatPullCount(exactPulls)}
                    </span>
                    <span className="text-xs text-slate-400">抽</span>
                  </div>
                  <div className="mt-2.5 rounded-xl bg-white/10 py-1.5 text-center text-xs font-extrabold text-white transition group-hover:bg-amber-400 group-hover:text-slate-950">
                    ¥{pack.rmb}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
