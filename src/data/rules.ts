import type { RulePreset, RulePresetId } from '../types/gacha';

export const RULE_PRESETS: RulePreset[] = [
  {
    id: 'hoyoverse',
    name: '米家规则',
    description: '5★ 0.6%，74 抽软保底 +6%/抽，90 抽硬保底，50/50 大小保底',
    base5Rate: 0.006,
    softPityStart: 74,
    softPityStep: 0.06,
    hardPity5: 90,
    base4Rate: 0.051,
    hardPity4: 10,
    featured5WinRate: 0.5,
    has5050Guarantee: true,
    featured4WinRate: 0.5,
    fakePurpleChance: 0.16,
  },
  {
    id: 'arknights',
    name: '明日方舟规则',
    description: '高星 2.0%，51 抽起 +2%/抽，99 抽硬保底，50% UP',
    base5Rate: 0.02,
    softPityStart: 51,
    softPityStep: 0.02,
    hardPity5: 99,
    base4Rate: 0.1,
    hardPity4: 10,
    featured5WinRate: 0.5,
    has5050Guarantee: false,
    featured4WinRate: 0.5,
    fakePurpleChance: 0.14,
  },
  {
    id: 'wuwa',
    name: '鸣潮规则',
    description: '5★ 0.8%，66 抽软保底，80 抽硬保底，50/50 大小保底',
    base5Rate: 0.008,
    softPityStart: 66,
    softPityStep: 0.065,
    hardPity5: 80,
    base4Rate: 0.06,
    hardPity4: 10,
    featured5WinRate: 0.5,
    has5050Guarantee: true,
    featured4WinRate: 0.5,
    fakePurpleChance: 0.15,
  },
  {
    id: 'lucky',
    name: '高概率模式',
    description: '5★ 5.0%，25 抽软保底，35 抽硬保底，75% UP',
    base5Rate: 0.05,
    softPityStart: 25,
    softPityStep: 0.1,
    hardPity5: 35,
    base4Rate: 0.15,
    hardPity4: 10,
    featured5WinRate: 0.75,
    has5050Guarantee: true,
    featured4WinRate: 0.6,
    fakePurpleChance: 0.18,
  },
];

export const RULE_PRESET_MAP: Record<RulePresetId, RulePreset> = RULE_PRESETS.reduce(
  (acc, preset) => {
    acc[preset.id] = preset;
    return acc;
  },
  {} as Record<RulePresetId, RulePreset>,
);
