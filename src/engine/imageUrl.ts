export type ArtSizeMode = 'thumb' | 'stage' | 'full';

/**
 * 通过 wsrv.nl 公共免费图片代理转 WebP（自带全球缓存与 CORS）：
 * - thumb: 十连小卡与海报（h=640&we, q=88）
 * - stage: 主界面无框群像与逐张揭晓（h=1600&we, q=95；按高度上限且不放大，
 *          避免把原神 2048×1024 横图压成 1600×800，完整保留原生 2048×1024 清晰度）
 * - full:  全屏大图灯箱（不缩放 + 无损 WebP `ll`，零压缩模糊，保留原图全部像素）
 */
export function getOptimizedArtUrl(rawUrl: string, mode: ArtSizeMode = 'stage'): string {
  if (!rawUrl) return '';
  if (!/^https?:\/\//i.test(rawUrl)) return rawUrl;

  if (mode === 'full') {
    return `https://wsrv.nl/?url=${encodeURIComponent(rawUrl)}&output=webp&ll`;
  }
  if (mode === 'stage') {
    return `https://wsrv.nl/?url=${encodeURIComponent(rawUrl)}&h=1600&we&output=webp&q=95`;
  }
  return `https://wsrv.nl/?url=${encodeURIComponent(rawUrl)}&h=640&we&output=webp&q=88`;
}
