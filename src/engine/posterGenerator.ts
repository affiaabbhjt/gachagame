import { GAME_MAP, GAMES } from '../data/games';
import { getRarityTheme } from '../data/rarityTheme';
import { RULE_PRESET_MAP } from '../data/rules';
import type { CharacterItem, GachaSaveData, PullBatchResult } from '../types/gacha';
import { getOptimizedArtUrl } from './imageUrl';
import { computeCareerStats } from './storage';

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 8000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawStarfieldBackground(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#050816');
  bg.addColorStop(0.5, '#0b1129');
  bg.addColorStop(1, '#120b24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 星云光斑
  const glows: Array<[number, number, number, string]> = [
    [width * 0.2, height * 0.18, width * 0.34, 'rgba(56, 189, 248, 0.13)'],
    [width * 0.82, height * 0.22, width * 0.32, 'rgba(168, 85, 247, 0.14)'],
    [width * 0.52, height * 0.85, width * 0.38, 'rgba(251, 191, 36, 0.10)'],
  ];
  for (const [gx, gy, gr, color] of glows) {
    const rad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    rad.addColorStop(0, color);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);
  }

  // 繁星点缀
  for (let i = 0; i < 160; i++) {
    const sx = ((i * 7919) % 1000) / 1000 * width;
    const sy = ((i * 6271) % 1000) / 1000 * height;
    const sr = (i % 3 === 0 ? 1.7 : 0.9);
    ctx.fillStyle = `rgba(255,255,255,${0.25 + (i % 5) * 0.13})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFallbackCardArt(
  ctx: CanvasRenderingContext2D,
  ch: CharacterItem,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const theme = getRarityTheme(ch.nativeRarityNum);
  const c1 = theme.primary;
  const c2 = theme.secondary;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, `${c1}44`);
  grad.addColorStop(0.55, '#0b1026');
  grad.addColorStop(1, `${c2}55`);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // 星环几何纹章
  const cx = x + w / 2;
  const cy = y + h * 0.42;
  const radius = Math.min(w, h) * 0.28;
  ctx.save();
  ctx.strokeStyle = `${c1}99`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${c2}66`;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.24, 0, Math.PI * 2);
  ctx.stroke();

  // 菱形星芒
  ctx.fillStyle = `${c1}30`;
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.9);
  ctx.lineTo(cx + radius * 0.68, cy);
  ctx.lineTo(cx, cy + radius * 0.9);
  ctx.lineTo(cx - radius * 0.68, cy);
  ctx.closePath();
  ctx.fill();

  // 首字大徽章
  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 ${Math.round(radius * 0.95)}px "Noto Sans SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch.name.slice(0, 1), cx, cy + 2);
  ctx.restore();
}

export async function generateTenPullPoster(batch: PullBatchResult): Promise<string> {
  const width = 1280;
  const height = 780;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  drawStarfieldBackground(ctx, width, height);

  const rule = RULE_PRESET_MAP[batch.rulePresetId];
  const fiveStarCount = batch.items.filter((i) => i.character.rarity === 5).length;

  // 顶部标题区
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 16px "Noto Sans SC", sans-serif';
  ctx.fillText('抽卡战绩', 54, 54);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 34px "Noto Sans SC", sans-serif';
  ctx.fillText(batch.poolTitle, 54, 98);

  const badgeText =
    fiveStarCount >= 2
      ? `${fiveStarCount} 金`
      : fiveStarCount === 1
        ? batch.isFakePurpleToGold
          ? '紫变金 · 1 金'
          : '1 金'
        : '未出金';

  ctx.fillStyle = fiveStarCount > 0 ? '#fde68a' : '#94a3b8';
  ctx.font = '700 20px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(badgeText, width - 54, 72);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 15px "Noto Sans SC", sans-serif';
  ctx.fillText(
    `${rule.name}  ·  ${new Date(batch.timestamp).toLocaleString('zh-CN')}`,
    width - 54,
    100,
  );
  ctx.textAlign = 'left';

  // 预加载通过 wsrv.nl 加速且带 CORS 头的缩略立绘
  const loadedImages = await Promise.all(
    batch.items.map((item) => loadImageSafe(getOptimizedArtUrl(item.character.image, 'thumb'))),
  );

  // 卡片网格（单抽居中显示，十连 5x2 排列）
  const isSingle = batch.items.length === 1;
  const cols = isSingle ? 1 : 5;
  const cardW = isSingle ? 320 : 218;
  const cardH = isSingle ? 470 : 272;
  const gapX = 20;
  const gapY = 20;
  const totalW = cols * cardW + (cols - 1) * gapX;
  const startX = (width - totalW) / 2;
  const startY = isSingle ? 160 : 138;

  batch.items.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);
    const ch = item.character;
    const game = GAME_MAP[ch.gameId];

    const theme = getRarityTheme(ch.nativeRarityNum);
    const borderColor = theme.primary;

    ctx.save();
    drawRoundedRect(ctx, x, y, cardW, cardH, 16);
    ctx.clip();

    const img = loadedImages[idx];
    if (img) {
      // 先铺稀有度背景渐变，再绘制透明立绘
      const cardBg = ctx.createLinearGradient(x, y, x + cardW, y + cardH);
      cardBg.addColorStop(0, `${theme.primary}40`);
      cardBg.addColorStop(0.6, '#090e22');
      cardBg.addColorStop(1, `${theme.secondary}44`);
      ctx.fillStyle = cardBg;
      ctx.fillRect(x, y, cardW, cardH);

      if (ch.itemType === 'weapon' || ch.itemType === 'lightcone') {
        const pad = 18;
        const scale = Math.min((cardW - pad * 2) / img.width, (cardH - 72) / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, x + (cardW - dw) / 2, y + 14 + (cardH - 72 - dh) / 2, dw, dh);
      } else {
        const scale = Math.max(cardW / img.width, cardH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, x + (cardW - dw) / 2, y, dw, dh);
      }
    } else {
      drawFallbackCardArt(ctx, ch, x, y, cardW, cardH);
    }

    // 底部信息遮罩
    const shade = ctx.createLinearGradient(x, y + cardH * 0.45, x, y + cardH);
    shade.addColorStop(0, 'rgba(5, 8, 22, 0)');
    shade.addColorStop(0.75, 'rgba(5, 8, 22, 0.88)');
    shade.addColorStop(1, 'rgba(5, 8, 22, 0.98)');
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, cardW, cardH);

    // 顶部游戏标签
    const badgeLabel = `${game.name} · ${ch.nativeRarity}`;
    ctx.font = '700 11px "Noto Sans SC", sans-serif';
    const badgeW = Math.min(cardW - 20, ctx.measureText(badgeLabel).width + 16);
    drawRoundedRect(ctx, x + 10, y + 10, badgeW, 24, 8);
    ctx.fillStyle = 'rgba(5, 8, 22, 0.78)';
    ctx.fill();
    ctx.fillStyle = game.accentColor;
    ctx.fillText(badgeLabel, x + 18, y + 26);

    if (item.isNew) {
      drawRoundedRect(ctx, x + cardW - 56, y + 10, 46, 22, 8);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 11px "Noto Sans SC", sans-serif';
      ctx.fillText('NEW', x + cardW - 45, y + 25);
    }

    // 底部角色名与真实星级
    ctx.fillStyle =
      ch.nativeRarityNum === 6
        ? '#fdba74'
        : ch.nativeRarityNum === 5
          ? '#fde047'
          : ch.nativeRarityNum === 4
            ? '#d8b4fe'
            : '#7dd3fc';
    ctx.font = '700 14px "Noto Sans SC", sans-serif';
    ctx.fillText('★'.repeat(ch.nativeRarityNum), x + 14, y + cardH - 44);

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${isSingle ? 24 : 18}px "Noto Sans SC", sans-serif`;
    ctx.fillText(ch.name, x + 14, y + cardH - 18);

    ctx.restore();

    // 边框描边与金卡外发光
    ctx.save();
    if (ch.rarity === 5) {
      ctx.shadowColor = 'rgba(251, 191, 36, 0.65)';
      ctx.shadowBlur = 18;
    }
    drawRoundedRect(ctx, x, y, cardW, cardH, 16);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = ch.rarity === 5 ? 2.6 : 1.4;
    ctx.stroke();
    ctx.restore();
  });

  // 底部时间戳
  ctx.fillStyle = 'rgba(148, 163, 184, 0.68)';
  ctx.font = '500 14px "Noto Sans SC", sans-serif';
  ctx.fillText(new Date(batch.timestamp).toLocaleString('zh-CN'), 54, height - 28);

  return canvas.toDataURL('image/png');
}

export async function generateCareerPoster(save: GachaSaveData): Promise<string> {
  const width = 920;
  const height = 1140;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  drawStarfieldBackground(ctx, width, height);
  const stats = computeCareerStats(save.history);

  // 顶部标题
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 38px "Noto Sans SC", sans-serif';
  ctx.fillText('抽卡统计', 56, 108);

  // 核心数据 4 宫格
  const cards = [
    { label: '累计总抽数', value: `${stats.totalPulls} 抽`, color: '#38bdf8' },
    { label: '5★ 出金总数', value: `${stats.fiveStarCount} 金`, color: '#fbbf24' },
    {
      label: '平均出金水位',
      value: stats.avgFiveStarPity > 0 ? `${stats.avgFiveStarPity} 抽` : '—',
      color: '#c084fc',
    },
    {
      label: '等效模拟氪金',
      value: `¥ ${save.totalSpentRmb.toLocaleString()}`,
      color: '#fb7185',
    },
  ];

  cards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 56 + col * 412;
    const y = 192 + row * 134;
    drawRoundedRect(ctx, x, y, 392, 114, 18);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 16px "Noto Sans SC", sans-serif';
    ctx.fillText(c.label, x + 26, y + 40);

    ctx.fillStyle = c.color;
    ctx.font = '900 34px "Noto Sans SC", sans-serif';
    ctx.fillText(c.value, x + 26, y + 88);
  });

  // 各游戏出金分布
  const distY = 492;
  drawRoundedRect(ctx, 56, distY, 804, 240, 20);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 20px "Noto Sans SC", sans-serif';
  ctx.fillText('各游戏出金分布', 84, distY + 42);

  const maxGame5 = Math.max(1, ...GAMES.map((g) => stats.fiveStarByGame[g.id] ?? 0));
  GAMES.forEach((game, idx) => {
    const rowY = distY + 76 + idx * 38;
    const count = stats.fiveStarByGame[game.id] ?? 0;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 16px "Noto Sans SC", sans-serif';
    ctx.fillText(game.name, 84, rowY + 14);

    const barX = 240;
    const barMaxW = 510;
    drawRoundedRect(ctx, barX, rowY, barMaxW, 18, 9);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fill();

    if (count > 0) {
      const barW = Math.max(24, (count / maxGame5) * barMaxW);
      drawRoundedRect(ctx, barX, rowY, barW, 18, 9);
      ctx.fillStyle = game.accentColor;
      ctx.fill();
    }

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 16px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${count} 金`, 832, rowY + 15);
    ctx.textAlign = 'left';
  });

  // 最近出金高光墙
  const listY = 762;
  drawRoundedRect(ctx, 56, listY, 804, 300, 20);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.font = '700 20px "Noto Sans SC", sans-serif';
  ctx.fillText('最近 5★ 出金轨迹', 84, listY + 42);

  if (stats.recentFiveStars.length === 0) {
    ctx.fillStyle = '#64748b';
    ctx.font = '500 17px "Noto Sans SC", sans-serif';
    ctx.fillText('暂无 5★ 记录', 84, listY + 100);
  } else {
    stats.recentFiveStars.slice(0, 8).forEach((entry, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 84 + col * 384;
      const y = listY + 74 + row * 52;
      const game = GAME_MAP[entry.gameId];

      drawRoundedRect(ctx, x, y, 364, 42, 10);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
      ctx.fill();

      ctx.fillStyle = game.accentColor;
      ctx.font = '700 12px "Noto Sans SC", sans-serif';
      ctx.fillText(game.name, x + 14, y + 26);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 15px "Noto Sans SC", sans-serif';
      ctx.fillText(entry.characterName, x + 126, y + 26);

      ctx.fillStyle = entry.pityUsed5 <= 30 ? '#34d399' : '#fbbf24';
      ctx.font = '700 15px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'right';
      const tag = entry.isLost5050 ? '歪 · ' : entry.isFeatured ? 'UP · ' : '';
      ctx.fillText(`${tag}${entry.pityUsed5} 抽`, x + 348, y + 26);
      ctx.textAlign = 'left';
    });
  }

  ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
  ctx.font = '500 14px "Noto Sans SC", sans-serif';
  ctx.fillText(new Date().toLocaleString('zh-CN'), 56, height - 32);

  return canvas.toDataURL('image/png');
}
