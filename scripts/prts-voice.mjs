/**
 * PRTS Wiki 语音记录解析工具
 * 使用括号配对提取 {{VoiceData/word|中文|...}}，避免被嵌套的 {{DrName|前缀=Dr.}} 等模板提前截断。
 */

export function cleanPrtsText(str) {
  if (!str) return '';
  return String(str)
    .replace(/\{\{DrName(?:\|[^}]*)?\}\}/g, '博士')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\\n/g, ' ')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractBalancedTemplateArg(text, startIdx) {
  let i = startIdx;
  let depth = 1;
  while (i < text.length) {
    if (text[i] === '{' && text[i + 1] === '{') {
      depth += 1;
      i += 2;
    } else if (text[i] === '}' && text[i + 1] === '}') {
      depth -= 1;
      if (depth === 0) return text.slice(startIdx, i);
      i += 2;
    } else {
      i += 1;
    }
  }
  return text.slice(startIdx).split('\n')[0];
}

export function extractPrtsVoiceZh(voiceTxt, sceneNames = ['干员报到', '交谈1']) {
  if (!voiceTxt) return '';
  const needle = '{{VoiceData/word|中文|';
  for (const scene of sceneNames) {
    const sceneIdx = voiceTxt.indexOf(scene);
    if (sceneIdx < 0) continue;
    const sub = voiceTxt.slice(sceneIdx);
    const wordIdx = sub.indexOf(needle);
    if (wordIdx < 0) continue;
    const raw = extractBalancedTemplateArg(sub, wordIdx + needle.length);
    const cleaned = cleanPrtsText(raw);
    if (cleaned) return cleaned;
  }
  return '';
}
