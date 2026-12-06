import { useCallback, useEffect, useState } from 'react';

const HINT_DISMISSED_KEY = 'gacha_landscape_hint_dismissed_v1';

interface OrientationLockApi {
  lock?: (orientation: 'landscape' | 'portrait' | 'any') => Promise<void>;
  unlock?: () => void;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function readViewport() {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800 };
  }
  return { width: window.innerWidth, height: window.innerHeight };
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
  /** 当前是否处于“强制 CSS 旋转横屏”模式（用于 iOS Safari 等不支持原生锁屏横屏的环境） */
  isSimulatedLandscape: boolean;
  /** 当前是否处于原生全屏锁定的横屏模式 */
  isNativeLockedLandscape: boolean;
  /** 是否应启用紧凑单排横屏布局（物理手机横屏 或 CSS 旋转横屏） */
  isCompactLandscape: boolean;
  /** 是否显示竖屏下的“建议横屏”轻提示 */
  showPortraitHint: boolean;
  /** 一键切换横屏/竖屏（优先原生全屏+横屏锁定，不支持时自动降级为 CSS 旋转横屏） */
  toggleLandscape: () => Promise<'native' | 'simulated' | 'portrait'>;
  /** 关闭本次会话的竖屏提示 */
  dismissPortraitHint: () => void;
}

export function useMobileLandscape(): MobileLandscapeState {
  const [vp, setVp] = useState(readViewport);
  const [simulatedLandscape, setSimulatedLandscape] = useState(false);
  const [nativeLocked, setNativeLocked] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(readHintDismissed);

  useEffect(() => {
    const syncViewport = () => {
      const next = readViewport();
      setVp(next);
      // 用户物理横置手机后自动退出 CSS 模拟旋转，避免二次旋转
      if (next.width > next.height) {
        setSimulatedLandscape(false);
      }
    };

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setNativeLocked(false);
      }
    };

    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  const shortSide = Math.min(vp.width, vp.height);
  const isMobileViewport = shortSide <= 560;
  const isPortrait = vp.height >= vp.width;
  const isNaturalMobileLandscape = isMobileViewport && !isPortrait;
  const isCompactLandscape = isNaturalMobileLandscape || simulatedLandscape;
  const showPortraitHint = isMobileViewport && isPortrait && !simulatedLandscape && !hintDismissed;

  const dismissPortraitHint = useCallback(() => {
    setHintDismissed(true);
    try {
      window.sessionStorage.setItem(HINT_DISMISSED_KEY, '1');
    } catch {
      // 忽略无痕模式下 sessionStorage 异常
    }
  }, []);

  const toggleLandscape = useCallback(async (): Promise<'native' | 'simulated' | 'portrait'> => {
    const orientationApi = (
      typeof screen !== 'undefined' ? (screen.orientation as unknown as OrientationLockApi) : null
    );

    // 1. 若已在模拟横屏，切回竖屏
    if (simulatedLandscape) {
      setSimulatedLandscape(false);
      return 'portrait';
    }

    // 2. 若已在原生全屏横屏，退出全屏并解除锁定
    if (nativeLocked || document.fullscreenElement) {
      try {
        orientationApi?.unlock?.();
      } catch {
        // 忽略
      }
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // 忽略
      }
      setNativeLocked(false);
      return 'portrait';
    }

    // 3. 若物理屏幕已经是横屏，尝试进入全屏沉浸；否则优先原生全屏+横屏锁定，未真正变横屏时自动降级为 CSS 旋转横屏
    const rootEl = document.documentElement;
    if (typeof rootEl.requestFullscreen === 'function' && typeof orientationApi?.lock === 'function') {
      try {
        await withTimeout(rootEl.requestFullscreen(), 400);
        await withTimeout(orientationApi.lock('landscape'), 400);
        await new Promise((res) => window.setTimeout(res, 120));
        if (window.innerWidth > window.innerHeight) {
          setNativeLocked(true);
          return 'native';
        }
      } catch {
        // 原生锁定失败（常见于 iOS Safari、微信内置浏览器或开启了系统竖屏锁定）
      }
      // 未真正旋转为物理横屏，退出可能已进入的全屏，改用 CSS 90° 旋转横屏
      try {
        orientationApi?.unlock?.();
      } catch {
        // 忽略
      }
      try {
        if (document.fullscreenElement) {
          await withTimeout(document.exitFullscreen(), 300);
        }
      } catch {
        // 忽略
      }
    }

    if (window.innerHeight >= window.innerWidth) {
      setSimulatedLandscape(true);
      return 'simulated';
    }

    return 'portrait';
  }, [nativeLocked, simulatedLandscape]);

  return {
    isMobileViewport,
    isPortrait,
    isSimulatedLandscape: simulatedLandscape,
    isNativeLockedLandscape: nativeLocked,
    isCompactLandscape,
    showPortraitHint,
    toggleLandscape,
    dismissPortraitHint,
  };
}
