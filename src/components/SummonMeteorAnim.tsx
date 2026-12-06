import { FastForward } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../engine/soundEngine';
import type { UnifiedRarity } from '../types/gacha';

interface SummonMeteorAnimProps {
  maxRarity: UnifiedRarity;
  isFakePurpleToGold: boolean;
  onComplete: () => void;
  onSkipToSummary: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

export function SummonMeteorAnim({
  maxRarity,
  isFakePurpleToGold,
  onComplete,
  onSkipToSummary,
}: SummonMeteorAnimProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [reversedHint, setReversedHint] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const initialRarity: UnifiedRarity = isFakePurpleToGold ? 4 : maxRarity;
    soundEngine.playMeteorLaunch(initialRarity);

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const duration = isFakePurpleToGold ? 2350 : 1750;
    const startTime = performance.now();
    const sparks: Spark[] = [];
    let triggeredReverse = false;
    let animId = 0;

    const getPalette = (rarity: UnifiedRarity) => {
      if (rarity === 5) {
        return {
          core: '#fffbeb',
          glow: '#fbbf24',
          tail: '#f59e0b',
          accent: '#fde047',
        };
      }
      if (rarity === 4) {
        return {
          core: '#faf5ff',
          glow: '#c084fc',
          tail: '#9333ea',
          accent: '#e879f9',
        };
      }
      return {
        core: '#f0f9ff',
        glow: '#38bdf8',
        tail: '#2563eb',
        accent: '#7dd3fc',
      };
    };

    const spawnBurst = (cx: number, cy: number, color: string, count: number, speed = 11) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
        const mag = (0.35 + Math.random() * 0.95) * speed;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          size: Math.random() * 3.8 + 1.5,
          life: 0,
          maxLife: 28 + Math.random() * 26,
          color,
        });
      }
    };

    const render = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);

      // 判定「紫变金」临界点（t >= 0.52）
      const activeRarity: UnifiedRarity =
        isFakePurpleToGold && t >= 0.52 ? 5 : initialRarity;

      if (isFakePurpleToGold && !triggeredReverse && t >= 0.52) {
        triggeredReverse = true;
        setReversedHint(true);
        soundEngine.playPurpleToGoldBurst();
        spawnBurst(width * 0.52, height * 0.48, '#fde047', 85, 16);
        spawnBurst(width * 0.52, height * 0.48, '#ffffff', 40, 10);
      }

      const palette = getPalette(activeRarity);

      // 深空背景拖尾清除
      ctx.fillStyle = 'rgba(4, 6, 16, 0.28)';
      ctx.fillRect(0, 0, width, height);

      // 星空径向背景呼吸光
      const ambient = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        0,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.6,
      );
      ambient.addColorStop(0, `${palette.glow}22`);
      ambient.addColorStop(1, 'rgba(4, 6, 16, 0)');
      ctx.fillStyle = ambient;
      ctx.fillRect(0, 0, width, height);

      // 流星轨迹：从右上斜掠向中心偏左下
      const flyT = Math.min(1, t / 0.8);
      const easeT = 1 - Math.pow(1 - flyT, 2.2);
      const mx = width * 0.95 - easeT * width * 0.48;
      const my = height * 0.08 + easeT * height * 0.44;

      // 拖尾火花生成
      if (t < 0.84) {
        for (let i = 0; i < (activeRarity === 5 ? 5 : 3); i++) {
          sparks.push({
            x: mx + (Math.random() - 0.5) * 14,
            y: my + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.2) * 3.5 + 1.2,
            vy: (Math.random() - 0.5) * 3.5 - 1.2,
            size: Math.random() * 2.8 + 1,
            life: 0,
            maxLife: 22 + Math.random() * 18,
            color: Math.random() > 0.4 ? palette.accent : '#ffffff',
          });
        }
      }

      // 绘制流星光束拖尾
      const tailLen = activeRarity === 5 ? 340 : 240;
      const tailGrad = ctx.createLinearGradient(mx, my, mx + tailLen, my - tailLen * 0.62);
      tailGrad.addColorStop(0, palette.core);
      tailGrad.addColorStop(0.25, palette.glow);
      tailGrad.addColorStop(0.7, `${palette.tail}88`);
      tailGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.save();
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = activeRarity === 5 ? 14 : 9;
      ctx.lineCap = 'round';
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = activeRarity === 5 ? 36 : 22;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + tailLen, my - tailLen * 0.62);
      ctx.stroke();

      // 流星核心亮球
      const coreRadius = activeRarity === 5 ? 24 : 16;
      const coreGrad = ctx.createRadialGradient(mx, my, 0, mx, my, coreRadius * 2.5);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.35, palette.glow);
      coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(mx, my, coreRadius * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 绘制扩散星尘粒子
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        sp.life += 1;
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = sp.color;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
        }
      }

      // 紫变金瞬间的冲击光环
      if (isFakePurpleToGold && t >= 0.52 && t < 0.78) {
        const ringT = (t - 0.52) / 0.26;
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${1 - ringT})`;
        ctx.lineWidth = 6 * (1 - ringT) + 1;
        ctx.beginPath();
        ctx.arc(width * 0.52, height * 0.48, ringT * Math.max(width, height) * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 结尾白光转场爆发（t > 0.78）
      if (t > 0.78) {
        const flashT = (t - 0.78) / 0.22;
        const flashColor =
          activeRarity === 5
            ? `rgba(255, 250, 225, ${flashT})`
            : activeRarity === 4
              ? `rgba(243, 232, 255, ${flashT * 0.92})`
              : `rgba(224, 242, 254, ${flashT * 0.85})`;
        ctx.fillStyle = flashColor;
        ctx.fillRect(0, 0, width, height);
      }

      if (t >= 1) {
        onComplete();
        return;
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
    };
  }, [isFakePurpleToGold, maxRarity, onComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-[#040610]">
      <canvas ref={canvasRef} className="h-full w-full" />

      {reversedHint && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="animate-reveal-hero rounded-full border border-amber-300/70 bg-amber-500/20 px-7 py-2.5 text-lg font-black tracking-[0.28em] text-amber-100 shadow-[0_0_50px_rgba(251,191,36,0.75)] backdrop-blur-md">
            ✦ 紫变金 ✦
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onSkipToSummary}
        className="absolute top-4 right-4 z-20 flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/60 px-4 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:border-amber-300 hover:bg-slate-900/90"
      >
        <FastForward className="h-3.5 w-3.5" />
        跳过动画
      </button>
    </div>
  );
}
