import { useEffect, useRef } from 'react';

interface Star {
  nx: number;
  ny: number;
  r: number;
  alpha: number;
  speed: number;
  phase: number;
  hue: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export function StarfieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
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

    const starCount = Math.min(180, Math.floor((width * height) / 9500));
    const stars: Star[] = Array.from({ length: starCount }, () => ({
      nx: Math.random(),
      ny: Math.random(),
      r: Math.random() * 1.6 + 0.35,
      alpha: Math.random() * 0.65 + 0.25,
      speed: Math.random() * 0.015 + 0.005,
      phase: Math.random() * Math.PI * 2,
      hue: [200, 220, 265, 45][Math.floor(Math.random() * 4)],
    }));

    const shootingStars: ShootingStar[] = [];
    let frame = 0;

    const render = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);

      // 深邃宇宙星云底层
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#040610');
      bg.addColorStop(0.45, '#091026');
      bg.addColorStop(1, '#120a24');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // 柔和星云光晕
      const nebulae: Array<[number, number, number, string]> = [
        [width * 0.18, height * 0.2, Math.max(width, height) * 0.35, 'rgba(56, 189, 248, 0.09)'],
        [width * 0.82, height * 0.28, Math.max(width, height) * 0.32, 'rgba(168, 85, 247, 0.11)'],
        [width * 0.52, height * 0.88, Math.max(width, height) * 0.34, 'rgba(251, 191, 36, 0.06)'],
      ];
      for (const [nx, ny, nr, color] of nebulae) {
        const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      // 闪烁星点
      for (const s of stars) {
        s.phase += s.speed;
        const twinkle = 0.45 + 0.55 * Math.sin(s.phase);
        ctx.fillStyle = `hsla(${s.hue}, 85%, 88%, ${s.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(s.nx * width, s.ny * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 偶发背景流星
      if (frame % 210 === 0 && shootingStars.length < 2) {
        const fromRight = Math.random() > 0.35;
        shootingStars.push({
          x: fromRight ? width * (0.4 + Math.random() * 0.6) : width * Math.random() * 0.5,
          y: height * Math.random() * 0.28,
          vx: fromRight ? -(6 + Math.random() * 4) : 6 + Math.random() * 4,
          vy: 3.5 + Math.random() * 2.5,
          life: 0,
          maxLife: 46 + Math.random() * 24,
          color: Math.random() > 0.7 ? '#fde68a' : '#bae6fd',
        });
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const st = shootingStars[i];
        st.x += st.vx;
        st.y += st.vy;
        st.life += 1;
        const progress = st.life / st.maxLife;
        const opacity = Math.sin(progress * Math.PI);

        const tailX = st.x - st.vx * 8;
        const tailY = st.y - st.vy * 8;
        const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
        grad.addColorStop(0, st.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');

        ctx.save();
        ctx.globalAlpha = opacity * 0.85;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        ctx.restore();

        if (st.life >= st.maxLife) {
          shootingStars.splice(i, 1);
        }
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
