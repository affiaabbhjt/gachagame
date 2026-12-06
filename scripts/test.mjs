import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';
import { extractPrtsVoiceZh } from './prts-voice.mjs';

let server;
let engine;
let imageUrl;
let rules;

before(async () => {
  server = await createServer({
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  engine = await server.ssrLoadModule('/src/engine/gachaEngine.ts');
  imageUrl = await server.ssrLoadModule('/src/engine/imageUrl.ts');
  rules = await server.ssrLoadModule('/src/data/rules.ts');
});

after(async () => {
  if (server) await server.close();
});

describe('数据一致性与防回退检查', () => {
  it('四款游戏数据无重复 ID，且所有卡池 UP 引用均存在', () => {
    const ids = engine.ALL_CHARACTERS.map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length, '存在重复角色/武器 ID');

    for (const banner of engine.ALL_BANNERS) {
      for (const cid of [...banner.featured5Ids, ...banner.featured4Ids]) {
        assert.ok(engine.CHARACTER_MAP[cid], `卡池 ${banner.id} 引用了不存在的 ID: ${cid}`);
      }
    }
  });

  it('明日方舟 4★-6★ 干员全部使用 PRTS 精二立绘 (_2.png)，角色台词非空', () => {
    const akChars = engine.ALL_CHARACTERS.filter(
      (c) => c.gameId === 'arknights' && engine.isCharacterItem(c),
    );
    assert.ok(akChars.length > 200);
    for (const ch of akChars) {
      if (ch.nativeRarityNum >= 4) {
        assert.match(ch.image, /_2\.png$/, `干员 ${ch.name} 未使用精二立绘: ${ch.image}`);
      }
    }
    for (const ch of engine.ALL_CHARACTERS.filter(engine.isCharacterItem)) {
      assert.ok(ch.quote && ch.quote.trim().length > 0, `角色 ${ch.id} (${ch.name}) 缺少台词`);
    }
    for (const item of engine.ALL_CHARACTERS) {
      assert.doesNotMatch(
        item.quote || '',
        /\{\{|\}\}|DrName|\{NICKNAME\}/i,
        `条目 ${item.id} (${item.name}) 的台词/说明残留模板占位符: ${item.quote}`,
      );
    }
    for (const banner of engine.ALL_BANNERS) {
      assert.doesNotMatch(
        banner.name,
        /^[A-Za-z0-9\s'.,:;!?-]+$/,
        `卡池 ${banner.id} 名称未中文化: ${banner.name}`,
      );
    }

    const sampleVoice =
      '|干员报到\n|台词11={{VoiceData/word|中文|你好！终于见到你了，罗德岛的{{DrName|前缀=Dr.}}，我很荣幸。}}{{VoiceData/word|日文|}}';
    assert.equal(
      extractPrtsVoiceZh(sampleVoice),
      '你好！终于见到你了，罗德岛的博士，我很荣幸。',
    );
  });

  it('源码中不含已废弃的自造名「星海祈愿」且所有组件文件低于 20KB', () => {
    const walk = (dir, out = []) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (/\.(ts|tsx|css)$/.test(p)) out.push(p);
      }
      return out;
    };
    for (const file of walk('src')) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(!content.includes('星海祈愿'), `${file} 含禁用自造名「星海祈愿」`);
      const bytes = Buffer.byteLength(content, 'utf8');
      assert.ok(bytes <= 20_000, `${file} 超过 20,000 字节上限 (${bytes} B)`);
    }
  });
});

describe('卡池、舞台展示与保底引擎行为', () => {
  it('未选择任何卡池时返回 null（禁用抽卡）', () => {
    assert.equal(engine.buildActivePoolFromSelection([]), null);
  });

  it('默认 4 个当期 UP 池仅展示 4 位当期 UP，不混入非首发常驻角色', () => {
    const defaults = engine.getDefaultSelectedPoolIds();
    const pool = engine.buildActivePoolFromSelection(defaults);
    assert.ok(pool);

    const roster = engine.getShowcaseRoster(pool, 24);
    assert.equal(roster.length, 4, `预期展示 4 位当期 UP，实际为 ${roster.length}`);
    for (const ch of roster) {
      assert.ok(pool.displayFeatured5Ids.includes(ch.id), `非 UP 角色 ${ch.name} 混入首页舞台`);
    }
  });

  it('全选所有卡池时进入轮播（>4人）且排除无首发卡池的开服常驻角色', () => {
    const pool = engine.buildActivePoolFromSelection(engine.ALL_POOL_OPTION_IDS);
    assert.ok(pool);
    const roster = engine.getShowcaseRoster(pool, 24);
    assert.ok(roster.length > 4);

    const launchStandardsWithoutDebut = new Set([
      'gs_diluc',
      'gs_qin',
      'gs_qiqi',
      'gs_mona',
      'hsr_himeko',
      'hsr_welt',
      'ww_verina',
      'ww_calcharo',
    ]);
    for (const ch of roster) {
      assert.ok(
        !launchStandardsWithoutDebut.has(ch.id),
        `无首发卡池的常驻角色 ${ch.name} 不应出现在舞台轮播`,
      );
    }
  });

  it('单池抽卡在 90 抽内必定触发硬保底，大保底状态下出金必为当期 UP', () => {
    const firstGenshinBanner = engine.ALL_BANNERS.find((b) => b.gameId === 'genshin' && b.isCurrent);
    assert.ok(firstGenshinBanner);
    const pool = engine.buildActivePoolFromSelection([firstGenshinBanner.id]);
    assert.ok(pool);

    // 1. 从 0 水位起抽，最多 90 抽内必出 5★
    let pity = engine.getDefaultPityState();
    let ownedCounts = {};
    let got5At = -1;
    for (let i = 1; i <= 90; i++) {
      const res = engine.executePulls({
        pool,
        rulePresetId: 'hoyoverse',
        pity,
        ownedCounts,
        count: 1,
      });
      pity = res.nextPity;
      ownedCounts = res.nextOwnedCounts;
      if (res.batch.items[0].character.rarity === 5) {
        got5At = i;
        break;
      }
    }
    assert.ok(got5At >= 1 && got5At <= 90, `90 抽内未触发硬保底 (got5At=${got5At})`);

    // 2. 处于 89 抽且大保底（guaranteed5=true）时，下一抽必出当期 UP 5★
    const guaranteedRes = engine.executePulls({
      pool,
      rulePresetId: 'hoyoverse',
      pity: { pity5: 89, pity4: 0, guaranteed5: true, guaranteed4: false },
      ownedCounts,
      count: 1,
    });
    const item = guaranteedRes.batch.items[0];
    assert.equal(item.character.rarity, 5);
    assert.equal(item.isFeatured, true);
    assert.ok(pool.featured5Ids.includes(item.character.id));
  });

  it('图片代理参数：主舞台按高度 1600 不放大，全屏预览为无损 WebP', () => {
    const raw = 'https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_Mitya.png';
    const stageUrl = imageUrl.getOptimizedArtUrl(raw, 'stage');
    const fullUrl = imageUrl.getOptimizedArtUrl(raw, 'full');
    assert.match(stageUrl, /h=1600&we&output=webp&q=95/);
    assert.doesNotMatch(stageUrl, /[?&]w=/);
    assert.match(fullUrl, /output=webp&ll/);
  });
});
