import { Check, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { RULE_PRESETS } from '../data/rules';
import type { RulePresetId } from '../types/gacha';

interface SettingsModalProps {
  open: boolean;
  rulePresetId: RulePresetId;
  muted: boolean;
  onClose: () => void;
  onChangeRule: (ruleId: RulePresetId) => void;
  onToggleMute: () => void;
}

export function SettingsModal({
  open,
  rulePresetId,
  muted,
  onClose,
  onChangeRule,
  onToggleMute,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="glass-panel flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/15"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-amber-300" />
            <h2 className="text-lg font-black text-white">设置</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-6">
          {/* 抽卡规则选择 */}
          <div>
            <div className="mb-2.5 text-xs font-bold tracking-wider text-slate-300 uppercase">
              抽卡规则预设
            </div>
            <div className="flex flex-col gap-2.5">
              {RULE_PRESETS.map((rule) => {
                const active = rule.id === rulePresetId;
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => onChangeRule(rule.id)}
                    className={`flex cursor-pointer items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? 'border-amber-400/65 bg-amber-500/15 shadow-[0_0_20px_rgba(251,191,36,0.12)]'
                        : 'border-white/10 bg-slate-950/55 hover:border-white/25 hover:bg-slate-900/75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{rule.name}</span>
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                          基础 {(rule.base5Rate * 100).toFixed(1)}% · {rule.hardPity5} 抽保底
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {rule.description}
                      </p>
                    </div>
                    <div
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        active
                          ? 'border-amber-300 bg-amber-400 text-slate-950'
                          : 'border-slate-600 bg-slate-900'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 音效设置 */}
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-3">
            <div className="flex items-center gap-2.5">
              {muted ? (
                <VolumeX className="h-4 w-4 text-rose-300" />
              ) : (
                <Volume2 className="h-4 w-4 text-sky-300" />
              )}
              <div className="text-sm font-bold text-white">音效</div>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                muted
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                  : 'border-sky-400/45 bg-sky-500/20 text-sky-100'
              }`}
            >
              {muted ? '已静音' : '已开启'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
