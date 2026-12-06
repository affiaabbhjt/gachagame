import { ChevronLeft, ChevronRight, Image as ImageIcon, RotateCcw, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { GAME_MAP, GAMES } from '../data/games';
import { RULE_PRESET_MAP } from '../data/rules';
import { computeCareerStats } from '../engine/storage';
import type { GachaSaveData, GameId, UnifiedRarity } from '../types/gacha';

interface HistoryModalProps {
  open: boolean;
  save: GachaSaveData;
  generatingPoster: boolean;
  compactLandscape?: boolean;
  onClose: () => void;
  onGenerateCareerPoster: () => void;
  onResetSave: () => void;
}

const PAGE_SIZE = 10;

export function HistoryModal({
  open,
  save,
  generatingPoster,
  compactLandscape = false,
  onClose,
  onGenerateCareerPoster,
  onResetSave,
}: HistoryModalProps) {
  const [gameFilter, setGameFilter] = useState<GameId | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<UnifiedRarity | 'all'>('all');
  const [page, setPage] = useState(1);
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = useMemo(() => computeCareerStats(save.history), [save.history]);

  const filtered = useMemo(() => {
    return save.history.filter((entry) => {
      if (gameFilter !== 'all' && entry.gameId !== gameFilter) return false;
      if (rarityFilter !== 'all' && entry.rarity !== rarityFilter) return false;
      return true;
    });
  }, [save.history, gameFilter, rarityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  if (!open) return null;

  const statsGrid = (
    <div
      className={`grid border-b border-white/10 bg-slate-950/50 ${
        compactLandscape
          ? 'grid-cols-5 gap-1.5 px-3.5 py-2'
          : 'grid-cols-2 gap-2 px-4 py-3 sm:grid-cols-5 sm:gap-2.5 sm:px-6 sm:py-3.5'
      }`}
    >
      <div className="rounded-xl border border-white/10 bg-slate-900/70 px-2.5 py-1.5">
        <div className="text-[11px] text-slate-400">总抽数</div>
        <div
          className={`font-black text-white tabular-nums ${compactLandscape ? 'text-sm' : 'text-base sm:text-lg'}`}
        >
          {stats.totalPulls}
        </div>
      </div>
      <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5">
        <div className="text-[11px] text-amber-200/80">高星数量</div>
        <div
          className={`font-black text-amber-300 tabular-nums ${compactLandscape ? 'text-sm' : 'text-base sm:text-lg'}`}
        >
          {stats.fiveStarCount}
        </div>
      </div>
      <div className="rounded-xl border border-white/10 bg-slate-900/70 px-2.5 py-1.5">
        <div className="text-[11px] text-slate-400">平均出金</div>
        <div
          className={`font-black text-sky-300 tabular-nums ${compactLandscape ? 'text-sm' : 'text-base sm:text-lg'}`}
        >
          {stats.avgFiveStarPity > 0 ? stats.avgFiveStarPity : '—'}
        </div>
      </div>
      <div className="rounded-xl border border-white/10 bg-slate-900/70 px-2.5 py-1.5">
        <div className="text-[11px] text-slate-400">不歪率</div>
        <div
          className={`font-black text-purple-300 tabular-nums ${compactLandscape ? 'text-sm' : 'text-base sm:text-lg'}`}
        >
          {stats.winRatePercent !== null ? `${stats.winRatePercent}%` : '—'}
        </div>
      </div>
      <div
        className={`rounded-xl border border-white/10 bg-slate-900/70 px-2.5 py-1.5 ${
          compactLandscape ? '' : 'col-span-2 sm:col-span-1'
        }`}
      >
        <div className="text-[11px] text-slate-400">累计模拟</div>
        <div
          className={`font-black text-rose-300 tabular-nums ${compactLandscape ? 'text-sm' : 'text-base sm:text-lg'}`}
        >
          ¥{save.totalSpentRmb.toLocaleString()}
        </div>
      </div>
    </div>
  );

  const filterBar = (
    <div
      className={`flex flex-wrap items-center justify-between gap-1.5 border-b border-white/10 text-xs ${
        compactLandscape ? 'px-3.5 py-2' : 'px-4 py-2.5 sm:px-6 sm:py-3'
      }`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setGameFilter('all');
            setPage(1);
          }}
          className={`cursor-pointer rounded-lg px-2.5 py-1 font-semibold transition ${
            gameFilter === 'all'
              ? 'border border-sky-400/45 bg-sky-500/25 text-sky-100'
              : 'bg-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          全部游戏
        </button>
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              setGameFilter(g.id);
              setPage(1);
            }}
            className={`cursor-pointer rounded-lg px-2.5 py-1 font-semibold transition ${
              gameFilter === g.id
                ? 'border border-white/30 bg-white/15 text-white'
                : 'bg-white/5 text-slate-400 hover:text-slate-200'
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5">
        {(['all', 5, 4] as const).map((r) => (
          <button
            key={String(r)}
            type="button"
            onClick={() => {
              setRarityFilter(r);
              setPage(1);
            }}
            className={`cursor-pointer rounded-lg px-2.5 py-1 font-semibold transition ${
              rarityFilter === r
                ? r === 5
                  ? 'border border-amber-400/50 bg-amber-400/25 text-amber-200'
                  : r === 4
                    ? 'border border-purple-400/50 bg-purple-500/25 text-purple-200'
                    : 'border border-white/30 bg-white/15 text-white'
                : 'bg-white/5 text-slate-400 hover:text-slate-200'
            }`}
          >
            {r === 'all' ? '全部' : r === 5 ? '只看高星' : '只看中星'}
          </button>
        ))}
      </div>
    </div>
  );

  const tableContent = (
    <div className={compactLandscape ? 'px-3.5 py-2' : 'px-4 py-3 sm:px-6'}>
      {pageItems.length === 0 ? (
        <div className={`text-center text-sm text-slate-500 ${compactLandscape ? 'py-8' : 'py-14'}`}>
          当前筛选条件下暂无抽卡记录
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2 pr-3 font-semibold whitespace-nowrap">名称</th>
                <th className="py-2 pr-3 font-semibold whitespace-nowrap">所属游戏</th>
                <th className="py-2 pr-3 font-semibold whitespace-nowrap">卡池与规则</th>
                <th className="py-2 pr-3 font-semibold whitespace-nowrap">出货水位</th>
                <th className="py-2 text-right font-semibold whitespace-nowrap">时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {pageItems.map((entry) => {
                const game = GAME_MAP[entry.gameId];
                const rule = RULE_PRESET_MAP[entry.rulePresetId];
                const nameColor =
                  entry.nativeRarity === '6★'
                    ? 'font-bold text-orange-300'
                    : entry.nativeRarity === '5★'
                      ? 'font-bold text-amber-300'
                      : entry.nativeRarity === '4★'
                        ? 'font-semibold text-purple-300'
                        : 'text-slate-300';

                return (
                  <tr key={entry.uid} className="hover:bg-white/[0.03]">
                    <td className="py-2 pr-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className={nameColor}>{entry.characterName}</span>
                        <span className="text-[10px] text-slate-500">({entry.nativeRarity})</span>
                        {entry.isFeatured && entry.rarity === 5 && (
                          <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            UP
                          </span>
                        )}
                        {entry.isLost5050 && (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                            歪
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      <span className="font-semibold" style={{ color: game.accentColor }}>
                        {game.name}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-slate-300 whitespace-nowrap">
                      <span>{entry.poolTitle}</span>
                      <span className="ml-1.5 text-[10px] text-slate-500">[{rule.name}]</span>
                    </td>
                    <td className="py-2 pr-3 tabular-nums whitespace-nowrap">
                      {entry.rarity === 5 ? (
                        <span className="font-bold text-amber-300">第 {entry.pityUsed5} 抽</span>
                      ) : (
                        <span className="text-slate-500">水位 {entry.pityUsed5}</span>
                      )}
                    </td>
                    <td className="py-2 text-right text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleTimeString('zh-CN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md ${
        compactLandscape ? 'p-2' : 'p-3 sm:p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`glass-panel flex max-h-full w-full max-w-4xl flex-col overflow-hidden border border-white/15 ${
          compactLandscape ? 'h-full rounded-2xl' : 'rounded-3xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部标题栏（固定） */}
        <div
          className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 ${
            compactLandscape ? 'px-3.5 py-2' : 'px-4 py-3.5 sm:px-6 sm:py-4'
          }`}
        >
          <h2 className={`font-black text-white ${compactLandscape ? 'text-sm' : 'text-lg'}`}>
            历史记录
          </h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={generatingPoster}
              onClick={onGenerateCareerPoster}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-400/45 bg-sky-500/15 text-xs font-bold text-sky-100 transition hover:bg-sky-500/25 disabled:opacity-50 ${
                compactLandscape ? 'px-3 py-1' : 'px-3.5 py-1.5'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5 text-sky-300" />
              {generatingPoster ? '生成中…' : '生成战绩图'}
            </button>
            <button
              type="button"
              aria-label="关闭历史记录"
              onClick={onClose}
              className={`flex cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 ${
                compactLandscape ? 'h-7 w-7' : 'h-8 w-8'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 横屏与小竖屏下统计+筛选随表格一同滚动，避免固定头吃光列表空间 */}
        {compactLandscape ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {statsGrid}
            {filterBar}
            {tableContent}
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 overflow-y-auto sm:flex sm:flex-col sm:overflow-hidden">
              <div className="shrink-0">{statsGrid}</div>
              <div className="shrink-0">{filterBar}</div>
              <div className="sm:min-h-0 sm:flex-1 sm:overflow-y-auto">{tableContent}</div>
            </div>
          </div>
        )}

        {/* 底部翻页与重置栏（固定） */}
        <div
          className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 text-xs ${
            compactLandscape ? 'px-3.5 py-2' : 'px-4 py-3 sm:px-6 sm:py-3.5'
          }`}
        >
          <div className="flex items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-300 transition hover:bg-rose-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置本地记录
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-rose-300">确认清空所有记录？</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                    setPage(1);
                  }}
                  className="cursor-pointer rounded bg-rose-500 px-2.5 py-1 font-bold text-white"
                >
                  确认清空
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="cursor-pointer rounded bg-white/10 px-2.5 py-1 text-slate-300"
                >
                  取消
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 tabular-nums">
              共 {filtered.length} 条 · 第 {safePage} / {totalPages} 页
            </span>
            <button
              type="button"
              aria-label="上一页"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="下一页"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
