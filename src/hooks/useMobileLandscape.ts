import { useCallback, useEffect, useState } from 'react';

const HINT_DISMISSED_KEY = 'gacha_landscape_hint_dismissed_v1';

function readViewport() {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800 };
  }
  const vv = window.visualViewport;
  return {
    width: Math.round(vv?.width ?? window.innerWidth),
    height: Math.round(vv?.height ?? window.innerHeight),
  };
}

function readHintDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(HINT_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export interface MobileLandscapeState {
  /** 是否为手机/小屏设备（短边 <= 560px） */
  isMobileViewport: boolean;
  /** 物理视口是否处于竖屏 */
  isPortrait: boolean;
  /** 当前是否处于稳定的 CSS 90° 旋转横屏模式（兼容系统方向锁定与 iOS Safari） */
  isSimulatedLandscape: boolean;
  /** 是否应启用紧凑横屏布局（物理手机横屏 或 CSS 旋转横屏） */
  isCompactLandscape: boolean;
  /** 是否显示横竖屏切换按钮（仅手机竖屏或模拟横屏时显示） */
  showLandscapeToggle: boolean;
  /** 是否显示竖屏下的“建议横屏”轻提示 */
  showPortraitHint: boolean;
  /** 一键切换横屏/竖屏（直接采用稳定 CSS 旋转横屏，避免方向锁定下原生锁屏闪转弹回） */
  toggleLandscape: () => 'simulated' | 'portrait';
  /** 关闭本次会话的竖屏提示 */
  dismissPortraitHint: () => void;
}

export function useMobileLandscape(): MobileLandscapeState {
  const [vp, setVp] = useState(readViewport);
  const [simulatedLandscape, setSimulatedLandscape] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(readHintDismissed);

  useEffect(() => {
    const syncViewport = () => {
      const next = readViewport();
      setVp(next);
      // 用户解除方向锁定并物理横置手机后，自动退出 CSS 模拟旋转，避免二次旋转
      if (next.width > next.height) {
        setSimulatedLandscape(false);
      }
    };

    const vv = window.visualViewport;
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    vv?.addEventListener('resize', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      vv?.removeEventListener('resize', syncViewport);
    };
  }, []);

  // CSS 模拟横屏时锁住底层文档滚动，防止外层竖屏橡皮筋回弹
  useEffect(() => {
    if (!simulatedLandscape) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [simulatedLandscape]);

  const shortSide = Math.min(vp.width, vp.height);
  const isMobileViewport = shortSide <= 560;
  const isPortrait = vp.height >= vp.width;
  const isNaturalMobileLandscape = isMobileViewport && !isPortrait;
  const isCompactLandscape = isNaturalMobileLandscape || simulatedLandscape;
  const showLandscapeToggle = isMobileViewport && (isPortrait || simulatedLandscape);
  const showPortraitHint = isMobileViewport && isPortrait && !simulatedLandscape && !hintDismissed;

  const dismissPortraitHint = useCallback(() => {
    setHintDismissed(true);
    try {
      window.sessionStorage.setItem(HINT_DISMISSED_KEY, '1');
    } catch {
      // 忽略无痕模式下 sessionStorage 异常
    }
  }, []);

  const toggleLandscape = useCallback((): 'simulated' | 'portrait' => {
    if (simulatedLandscape) {
      setSimulatedLandscape(false);
      return 'portrait';
    }
    if (readViewport().height >= readViewport().width) {
      setSimulatedLandscape(true);
      return 'simulated';
    }
    return 'portrait';
  }, [simulatedLandscape]);

  return {
    isMobileViewport,
    isPortrait,
    isSimulatedLandscape: simulatedLandscape,
    isCompactLandscape,
    showLandscapeToggle,
    showPortraitHint,
    toggleLandscape,
    dismissPortraitHint,
  };
}
