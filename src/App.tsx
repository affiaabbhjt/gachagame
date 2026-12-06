import { RotateCw, Smartphone, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BannerStage } from './components/BannerStage';
import { CharacterLightbox } from './components/CharacterLightbox';
import { HistoryModal } from './components/HistoryModal';
import { PoolDrawer } from './components/PoolDrawer';
import { PosterPreviewModal } from './components/PosterPreviewModal';
import { RevealStage } from './components/RevealStage';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { SummaryGrid } from './components/SummaryGrid';
import { SummonMeteorAnim } from './components/SummonMeteorAnim';
import { TopBar } from './components/TopBar';
import { COST_PER_PULL } from './data/games';
import {
  ALL_POOL_OPTION_IDS,
  buildActivePoolFromSelection,
  executePulls,
  getDefaultPityState,
  getDefaultSelectedPoolIds,
  getPoolOptionsByGame,
  makePityStorageKey,
  POOL_OPTION_MAP,
} from './engine/gachaEngine';
import { generateCareerPoster, generateTenPullPoster } from './engine/posterGenerator';
import { soundEngine } from './engine/soundEngine';
import { clearSaveData, loadSaveData, persistSaveData } from './engine/storage';
import { useMobileLandscape } from './hooks/useMobileLandscape';
import type {
  CharacterItem,
  GachaSaveData,
  GameId,
  HistoryEntry,
  PullBatchResult,
  RechargePack,
  RulePresetId,
} from './types/gacha';

type SummonPhase = 'idle' | 'meteor' | 'reveal' | 'summary';

const FREE_REFILL_COOLDOWN_MS = 3000;

export function App() {
  const [save, setSave] = useState<GachaSaveData>(() => loadSaveData());
  const [selectedPoolIds, setSelectedPoolIds] = useState<string[]>(() =>
    getDefaultSelectedPoolIds(),
  );

  const [phase, setPhase] = useState<SummonPhase>('idle');
  const [currentBatch, setCurrentBatch] = useState<PullBatchResult | null>(null);

  const [poolDrawerOpen, setPoolDrawerOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inspectChar, setInspectChar] = useState<CharacterItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const {
    isSimulatedLandscape,
    isCompactLandscape,
    showLandscapeToggle,
    showPortraitHint,
    toggleLandscape,
    dismissPortraitHint,
  } = useMobileLandscape();

  // 免费领 50 抽 3 秒冷却状态
  const [freeRefillCooldownUntil, setFreeRefillCooldownUntil] = useState(0);
  const [nowTs, setNowTs] = useState(() => Date.now());

  const [generatingPoster, setGeneratingPoster] = useState(false);
  const [posterState, setPosterState] = useState<{
    dataUrl: string | null;
    title: string;
    fileName: string;
  }>({ dataUrl: null, title: '', fileName: 'poster.png' });

  useEffect(() => {
    soundEngine.setMuted(save.muted);
    persistSaveData(save);
  }, [save]);

  useEffect(() => {
    if (freeRefillCooldownUntil <= Date.now()) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowTs(current);
      if (current >= freeRefillCooldownUntil) {
        window.clearInterval(timer);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [freeRefillCooldownUntil]);

  const freeRefillCooldownSec = Math.max(
    0,
    Math.ceil((freeRefillCooldownUntil - nowTs) / 1000),
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const activePool = useMemo(
    () => buildActivePoolFromSelection(selectedPoolIds),
    [selectedPoolIds],
  );

  const pityStorageKey = activePool
    ? makePityStorageKey(save.rulePresetId, activePool.pityGroupKey)
    : makePityStorageKey(save.rulePresetId, 'none');
  const currentPity = save.pityMap[pityStorageKey] ?? getDefaultPityState();

  const handleTogglePool = (poolId: string) => {
    soundEngine.playClick();
    const opt = POOL_OPTION_MAP[poolId];
    if (!opt) return;

    const gameOptions = getPoolOptionsByGame(opt.gameId);
    const fullId = `${opt.gameId}:all`;
    const subPoolIds = gameOptions.filter((o) => o.kind === 'banner').map((o) => o.id);
    const allGameIds = gameOptions.map((o) => o.id);

    setSelectedPoolIds((prev) => {
      const nextSet = new Set(prev);

      if (opt.kind === 'all') {
        // 勾选「全池」自动勾选该游戏所有小池子；取消「全池」自动取消该游戏所有小池子
        const currentlySelected = nextSet.has(fullId);
        if (currentlySelected) {
          allGameIds.forEach((id) => nextSet.delete(id));
        } else {
          allGameIds.forEach((id) => nextSet.add(id));
        }
      } else {
        // 切换单个小池子，并与「全池」双向同步
        if (nextSet.has(poolId)) {
          nextSet.delete(poolId);
        } else {
          nextSet.add(poolId);
        }

        const allSubsChecked = subPoolIds.every((id) => nextSet.has(id));
        if (allSubsChecked && subPoolIds.length > 0) {
          nextSet.add(fullId);
        } else {
          nextSet.delete(fullId);
        }
      }

      return ALL_POOL_OPTION_IDS.filter((id) => nextSet.has(id));
    });
  };

  const handleToggleGameAll = (gameId: GameId) => {
    soundEngine.playClick();
    const gamePoolIds = getPoolOptionsByGame(gameId).map((o) => o.id);
    setSelectedPoolIds((prev) => {
      const allSelected = gamePoolIds.every((id) => prev.includes(id));
      if (allSelected) {
        return prev.filter((id) => !gamePoolIds.includes(id));
      }
      const merged = new Set([...prev, ...gamePoolIds]);
      return ALL_POOL_OPTION_IDS.filter((id) => merged.has(id));
    });
  };

  const handleSelectAllPools = () => {
    soundEngine.playClick();
    setSelectedPoolIds([...ALL_POOL_OPTION_IDS]);
  };

  const handleClearAllPools = () => {
    soundEngine.playClick();
    setSelectedPoolIds([]);
  };

  const handleFreeRefill = () => {
    const now = Date.now();
    if (now < freeRefillCooldownUntil) return;

    soundEngine.playRecharge();
    setNowTs(now);
    setFreeRefillCooldownUntil(now + FREE_REFILL_COOLDOWN_MS);
    setSave((prev) => ({ ...prev, tickets: prev.tickets + 50 }));
    showToast('已领取 50 抽');
  };

  const handleBuyPack = (pack: RechargePack) => {
    soundEngine.playRecharge();
    const hasFirst = !save.claimedFirstBonusPackIds.includes(pack.id);
    const gainedCurrency = hasFirst ? pack.firstBonusCurrency : pack.normalCurrency;
    const totalFraction = (save.ticketFraction ?? 0) + gainedCurrency / COST_PER_PULL;
    const gainedWhole = Math.floor(totalFraction + 1e-9);
    const nextFraction = Math.max(0, totalFraction - gainedWhole);

    setSave((prev) => {
      const prevHasFirst = !prev.claimedFirstBonusPackIds.includes(pack.id);
      const curr = prevHasFirst ? pack.firstBonusCurrency : pack.normalCurrency;
      const tot = (prev.ticketFraction ?? 0) + curr / COST_PER_PULL;
      const whole = Math.floor(tot + 1e-9);
      return {
        ...prev,
        tickets: prev.tickets + whole,
        ticketFraction: Math.max(0, tot - whole),
        totalSpentRmb: prev.totalSpentRmb + pack.rmb,
        claimedFirstBonusPackIds: prevHasFirst
          ? [...prev.claimedFirstBonusPackIds, pack.id]
          : prev.claimedFirstBonusPackIds,
      };
    });

    const remainUnits = Math.round(nextFraction * COST_PER_PULL);
    const remainText = remainUnits > 0 ? `（余 ${remainUnits}/${COST_PER_PULL} 点数）` : '';
    showToast(`充值 ¥${pack.rmb}（+${gainedCurrency} 点数），+${gainedWhole} 抽${remainText}`);
  };

  const handleChangeRule = (ruleId: RulePresetId) => {
    soundEngine.playClick();
    setSave((prev) => ({ ...prev, rulePresetId: ruleId }));
  };

  const handlePull = useCallback(
    (count: 1 | 10) => {
      if (!activePool) return;

      if (save.tickets < count) {
        soundEngine.playClick();
        showToast(`余额不足，需要 ${count} 抽`);
        setShopOpen(true);
        return;
      }

      const { batch, nextPity, nextOwnedCounts } = executePulls({
        count,
        pool: activePool,
        rulePresetId: save.rulePresetId,
        pity: currentPity,
        ownedCounts: save.ownedCounts,
      });

      const newEntries: HistoryEntry[] = [...batch.items].reverse().map((item) => ({
        uid: item.uid,
        characterId: item.character.id,
        characterName: item.character.name,
        gameId: item.character.gameId,
        rarity: item.character.rarity,
        nativeRarity: item.character.nativeRarity,
        poolTitle: batch.poolTitle,
        rulePresetId: batch.rulePresetId,
        pityUsed5: item.pityUsed5,
        isFeatured: item.isFeatured,
        isLost5050: item.isLost5050,
        timestamp: item.timestamp,
      }));

      setSave((prev) => ({
        ...prev,
        tickets: prev.tickets - count,
        pityMap: {
          ...prev.pityMap,
          [pityStorageKey]: nextPity,
        },
        ownedCounts: nextOwnedCounts,
        history: [...newEntries, ...prev.history],
      }));

      setCurrentBatch(batch);
      setPhase('meteor');
    },
    [activePool, save.tickets, save.rulePresetId, save.ownedCounts, currentPity, pityStorageKey, showToast],
  );

  const handleGenerateBatchPoster = async () => {
    if (!currentBatch) return;
    setGeneratingPoster(true);
    try {
      const dataUrl = await generateTenPullPoster(currentBatch);
      setPosterState({
        dataUrl,
        title: `${currentBatch.poolTitle} · 抽卡战绩`,
        fileName: `gacha-pull-${Date.now()}.png`,
      });
    } finally {
      setGeneratingPoster(false);
    }
  };

  const handleGenerateCareerPoster = async () => {
    setGeneratingPoster(true);
    try {
      const dataUrl = await generateCareerPoster(save);
      setPosterState({
        dataUrl,
        title: '抽卡统计',
        fileName: `gacha-stats-${Date.now()}.png`,
      });
    } finally {
      setGeneratingPoster(false);
    }
  };

  const handleResetSave = () => {
    const fresh = clearSaveData();
    setSave(fresh);
    showToast('已重置本地记录');
  };

  const handleToggleLandscape = useCallback(() => {
    soundEngine.playClick();
    const mode = toggleLandscape();
    if (mode === 'simulated') {
      showToast('已切换为横屏视图');
    }
  }, [toggleLandscape, showToast]);

  return (
    <div
      className={`flex flex-col text-slate-100 ${
        isSimulatedLandscape
          ? 'app-simulated-landscape'
          : isCompactLandscape
            ? 'relative min-h-dvh overflow-x-hidden overflow-y-auto'
            : 'relative min-h-dvh'
      }`}
    >
      <StarfieldCanvas />

      <TopBar
        tickets={save.tickets}
        muted={save.muted}
        showLandscapeToggle={showLandscapeToggle}
        isLandscapeActive={isSimulatedLandscape}
        compactLandscape={isCompactLandscape}
        onToggleLandscape={handleToggleLandscape}
        onOpenShop={() => {
          soundEngine.playClick();
          setShopOpen(true);
        }}
        onOpenHistory={() => {
          soundEngine.playClick();
          setHistoryOpen(true);
        }}
        onOpenSettings={() => {
          soundEngine.playClick();
          setSettingsOpen(true);
        }}
        onToggleMute={() => {
          setSave((prev) => ({ ...prev, muted: !prev.muted }));
        }}
      />

      {/* 移动端竖屏轻提示：引导横屏并支持一键切换，可随时关闭 */}
      {showPortraitHint && (
        <div className="relative z-20 flex items-center justify-between gap-2 border-b border-white/10 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-200 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5 shrink-0 rotate-90 text-sky-300" />
            <span className="truncate">横屏浏览立绘效果更佳</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleLandscape}
              className="flex cursor-pointer items-center gap-1 rounded-full border border-sky-400/45 bg-sky-500/20 px-2.5 py-1 text-xs font-semibold text-sky-100 transition hover:bg-sky-500/30 active:scale-95"
            >
              <RotateCw className="h-3 w-3" />
              <span>切换横屏</span>
            </button>
            <button
              type="button"
              aria-label="关闭横屏提示"
              onClick={dismissPortraitHint}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 极简主舞台：仅展示当前选中卡池角色立绘与卡池/单抽/十连按钮 */}
      <main
        className={`relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col ${
          isCompactLandscape ? 'safe-px py-1' : 'px-4 py-4 sm:py-6 md:px-8 md:py-8'
        }`}
      >
        <BannerStage
          pool={activePool}
          selectedPoolCount={selectedPoolIds.length}
          compactLandscape={isCompactLandscape}
          paused={
            phase !== 'idle' ||
            Boolean(inspectChar) ||
            poolDrawerOpen ||
            shopOpen ||
            historyOpen ||
            settingsOpen
          }
          onOpenPools={() => {
            soundEngine.playClick();
            setPoolDrawerOpen(true);
          }}
          onInspectCharacter={(ch) => setInspectChar(ch)}
          onPull={handlePull}
        />
      </main>

      {/* 抽卡演出状态机 */}
      {phase === 'meteor' && currentBatch && (
        <SummonMeteorAnim
          maxRarity={currentBatch.maxRarity}
          isFakePurpleToGold={currentBatch.isFakePurpleToGold}
          onComplete={() => setPhase('reveal')}
          onSkipToSummary={() => setPhase('summary')}
        />
      )}

      {phase === 'reveal' && currentBatch && (
        <RevealStage
          batch={currentBatch}
          compactLandscape={isCompactLandscape}
          onFinish={() => setPhase('summary')}
        />
      )}

      {phase === 'summary' && currentBatch && (
        <SummaryGrid
          batch={currentBatch}
          compactLandscape={isCompactLandscape}
          isSimulatedLandscape={isSimulatedLandscape}
          onClose={() => setPhase('idle')}
          onPullAgain={(count) => handlePull(count)}
          onGeneratePoster={handleGenerateBatchPoster}
          generatingPoster={generatingPoster}
        />
      )}

      {/* 收纳后的卡池选择与池内名单抽屉 */}
      <PoolDrawer
        open={poolDrawerOpen}
        selectedPoolIds={selectedPoolIds}
        activePool={activePool}
        compactLandscape={isCompactLandscape}
        onClose={() => setPoolDrawerOpen(false)}
        onTogglePool={handleTogglePool}
        onToggleGameAll={handleToggleGameAll}
        onSelectAll={handleSelectAllPools}
        onClearAll={handleClearAllPools}
        onInspectCharacter={(ch) => setInspectChar(ch)}
      />

      {/* 完整大图预览灯箱 */}
      <CharacterLightbox
        character={inspectChar}
        compactLandscape={isCompactLandscape}
        isSimulatedLandscape={isSimulatedLandscape}
        onClose={() => setInspectChar(null)}
      />

      {/* 弹窗层 */}
      <ShopModal
        open={shopOpen}
        tickets={save.tickets}
        ticketFraction={save.ticketFraction ?? 0}
        totalSpentRmb={save.totalSpentRmb}
        claimedFirstBonusPackIds={save.claimedFirstBonusPackIds}
        freeRefillCooldownSec={freeRefillCooldownSec}
        compactLandscape={isCompactLandscape}
        onClose={() => setShopOpen(false)}
        onBuyPack={handleBuyPack}
        onFreeRefill={handleFreeRefill}
      />

      <SettingsModal
        open={settingsOpen}
        rulePresetId={save.rulePresetId}
        muted={save.muted}
        compactLandscape={isCompactLandscape}
        onClose={() => setSettingsOpen(false)}
        onChangeRule={handleChangeRule}
        onToggleMute={() => setSave((prev) => ({ ...prev, muted: !prev.muted }))}
      />

      <HistoryModal
        open={historyOpen}
        save={save}
        generatingPoster={generatingPoster}
        compactLandscape={isCompactLandscape}
        onClose={() => setHistoryOpen(false)}
        onGenerateCareerPoster={handleGenerateCareerPoster}
        onResetSave={handleResetSave}
      />

      <PosterPreviewModal
        dataUrl={posterState.dataUrl}
        title={posterState.title}
        fileName={posterState.fileName}
        onClose={() => setPosterState((p) => ({ ...p, dataUrl: null }))}
      />

      {/* Toast 轻提示 */}
      {toast && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-[70] -translate-x-1/2">
          <div className="rounded-full border border-amber-300/45 bg-slate-900/95 px-5 py-2.5 text-xs font-bold text-amber-100 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-md">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
