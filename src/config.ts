export const PALETTE = {
  bgDeep: '#0D1F2D',
  bgSea: '#143247',
  red: '#FF4D4F',
  gold: '#FFC53D',
  teal: '#36CFC9',
  mud: '#3B5949',
  mudDark: '#263B30',
  paper: '#FFFDF7',
  ink: '#111820',
  muted: '#8FA6B8',
  green: '#52C41A'
} as const;

export type WindowHint = 'gold' | 'tech' | 'rust' | 'flaw';
export type ItemTier = 'trash' | 'normal' | 'rare' | 'jackpot';

export interface ItemDef {
  id: string;
  name: string;
  tier: ItemTier;
  windowHint: WindowHint;
  baseValue: number;
  tagline: string;
  shape: 'filter' | 'toilet' | 'key' | 'watch' | 'core' | 'engine' | 'tub' | 'trophy' | 'speaker' | 'ac';
}

export interface BoxTierDef {
  id: string;
  name: string;
  cost: number;
  clue: string;
  weights: Record<ItemTier, number>;
}

export interface BoatStage {
  name: string;
  minCash: number;
  slogan: string;
}

export const GAME_CONFIG = {
  boxesPerDay: 2,
  startCash: 1200,
  dailyAllowanceFloor: 450,
  window1Ratio: 0.10,
  window2Ratio: 0.25,
  pityLossTrigger: 2,
  canvasWidth: 405,
  canvasHeight: 720
} as const;

// Escalating daily rent pressure (Day 1 -> Day 5, then x1.75 endless scaling)
export const DAY_RENTS = [1200, 3200, 8000, 18000, 40000] as const;

export function getRentForDay(day: number): number {
  if (day <= DAY_RENTS.length) return DAY_RENTS[day - 1];
  const base = DAY_RENTS[DAY_RENTS.length - 1];
  return Math.round((base * Math.pow(1.75, day - DAY_RENTS.length)) / 100) * 100;
}

export const ITEMS: ItemDef[] = [
  {
    id: 'ssr_filter',
    name: '神级海水过滤器',
    tier: 'jackpot',
    windowHint: 'rust',
    baseValue: 38000,
    tagline: '锈壳包神物！阿强梦寐以求的终极逆袭神器！',
    shape: 'filter'
  },
  {
    id: 'gold_toilet',
    name: '24K 纯金马桶',
    tier: 'jackpot',
    windowHint: 'gold',
    baseValue: 24000,
    tagline: '真金实料！坐在上面漂流全海最靓！',
    shape: 'toilet'
  },
  {
    id: 'yacht_key',
    name: '豪华游艇产权证',
    tier: 'jackpot',
    windowHint: 'tech',
    baseValue: 55000,
    tagline: '防水钛盒封存，直接一步登天！',
    shape: 'key'
  },
  {
    id: 'gold_watch',
    name: '船长古董金表',
    tier: 'rare',
    windowHint: 'gold',
    baseValue: 8200,
    tagline: '机芯还在走，硬通货稳赚不赔！',
    shape: 'watch'
  },
  {
    id: 'pure_core',
    name: '军用级净水滤芯',
    tier: 'rare',
    windowHint: 'tech',
    baseValue: 9600,
    tagline: '海面上万人疯抢的救命硬货！',
    shape: 'core'
  },
  {
    id: 'old_engine',
    name: '二手船用马达',
    tier: 'normal',
    baseValue: 2600,
    windowHint: 'tech',
    tagline: '擦干火花塞还能轰隆隆转起来。',
    shape: 'engine'
  },
  {
    id: 'fake_tub',
    name: '刷金漆的漏水澡盆',
    tier: 'trash',
    windowHint: 'gold',
    baseValue: 70,
    tagline: '上半截刷着亮金漆，底下全是破红塑料裂缝！',
    shape: 'tub'
  },
  {
    id: 'fake_trophy',
    name: '拼夕夕镀金塑料杯',
    tier: 'trash',
    windowHint: 'gold',
    baseValue: 50,
    tagline: '上半截闪闪发光，底座写着 9.9 包邮！',
    shape: 'trophy'
  },
  {
    id: 'loud_speaker',
    name: '大妈广场舞破音响',
    tier: 'trash',
    windowHint: 'tech',
    baseValue: 110,
    tagline: '青色灯圈唬人，里面喇叭早泡烂了！',
    shape: 'speaker'
  },
  {
    id: 'rust_ac',
    name: '死沉的报废空调外机',
    tier: 'trash',
    windowHint: 'rust',
    baseValue: 90,
    tagline: '外框像过滤器，里面铜管早被抽空了！',
    shape: 'ac'
  }
];

export const BOX_TIERS: BoxTierDef[] = [
  {
    id: 'box_small',
    name: '浅滩海泥团',
    cost: 350,
    clue: '低风险保底 · 偶尔漏出真金边角',
    weights: { trash: 52, normal: 24, rare: 18, jackpot: 6 }
  },
  {
    id: 'box_mid',
    name: '沉船铁锈箱',
    cost: 1400,
    clue: '金属反应强 · 净水芯高发区',
    weights: { trash: 46, normal: 18, rare: 24, jackpot: 12 }
  },
  {
    id: 'box_big',
    name: '深海巨无霸盲盒',
    cost: 4800,
    clue: '一刀穷一刀富 · 赌命还巨额房租',
    weights: { trash: 44, normal: 10, rare: 22, jackpot: 24 }
  }
];

export const BOAT_STAGES: BoatStage[] = [
  { name: '破红塑料澡盆', minCash: 0, slogan: '交不起租就只能继续划澡盆' },
  { name: '加固拼装木筏', minCash: 4500, slogan: '终于不用脚堵漏水眼了' },
  { name: '双发铁皮快艇', minCash: 18000, slogan: '引擎一响，隔壁老王看傻' },
  { name: '三层豪华游艇', minCash: 58000, slogan: '实现净水自由，走上人生巅峰' },
  { name: '海上黄金皇宫', minCash: 135000, slogan: '三十年河东河西，全海首富！' }
];

export const HINT_META: Record<
  WindowHint,
  {
    label: string;
    dealer1: string;
    dealer2Up: string;
    dealer2Down: string;
    mult1: [number, number];
    mult2: [number, number];
  }
> = {
  gold: {
    label: '窗口大面积露金！',
    dealer1: '露金了！兄弟我先出个高价收，见好就收还是再冲一窗？',
    dealer2Up: '卧槽金面更大了还没破绽！我加码翻倍收，卖不卖？！',
    dealer2Down: '虽然还有金，但看着有点悬，我就给这个价！',
    mult1: [2.2, 3.3],
    mult2: [4.2, 6.4]
  },
  tech: {
    label: '露出青色精密件！',
    dealer1: '像是净水核心零件！我出溢价买断，敢不敢继续冲？',
    dealer2Up: '这青光绝对是高端硬货！我再追价现结，快卖给我！',
    dealer2Down: '看着像零件又不敢打包票，我最多加这么点！',
    mult1: [1.5, 2.3],
    mult2: [2.8, 4.4]
  },
  rust: {
    label: '灰暗锈铁无金光…',
    dealer1: '切垮咯全是铁皮！我给点废铁钱回口血，不服再冲一窗？',
    dealer2Up: '还是灰扑扑的铁框，但有点重，我稍微多加点废铁钱！',
    dealer2Down: '冲这么大块全是生锈铁皮，我压价收垃圾了啊！',
    mult1: [0.3, 0.55],
    mult2: [0.22, 0.45]
  },
  flaw: {
    label: '坏了！露出破洞/塑料底！',
    dealer1: '哈哈露馅了！这底下是破塑料/空洞，我只能给废品价！',
    dealer2Up: '都露破绽了还想卖高价？给你点零钱打发了！',
    dealer2Down: '哈哈哈刚才不卖吧？！现在露底破洞了，我反悔大砍价！',
    mult1: [0.15, 0.3],
    mult2: [0.1, 0.22]
  }
};

export function getEndTitle(daysSurvived: number, peakCash: number): { title: string; comment: string } {
  if (daysSurvived >= 6 || peakCash >= 135000) {
    return { title: '海王至尊 · 过滤器之神', comment: `硬扛 ${daysSurvived} 天天价租金，全海奸商见你直接跪下！` };
  }
  if (daysSurvived >= 4 || peakCash >= 58000) {
    return { title: '游艇逆袭赌神', comment: `撑过 ${daysSurvived} 天收租高压，眼光毒到奸商发抖！` };
  }
  if (daysSurvived >= 2 || peakCash >= 12000) {
    return { title: '深海反杀老油条', comment: `活过 ${daysSurvived} 天，离换豪华游艇只差一锤！` };
  }
  return { title: '红澡盆终身欠租船长', comment: '第一天租金都没凑够就被房东踹回红澡盆，速速复仇！' };
}
