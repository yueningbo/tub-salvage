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
  shape:
    | 'filter'
    | 'toilet'
    | 'key'
    | 'watch'
    | 'core'
    | 'engine'
    | 'tub'
    | 'trophy'
    | 'speaker'
    | 'ac'
    | 'vase'
    | 'pot'
    | 'goldbar'
    | 'choco';
}

export interface BoxTierDef {
  id: string;
  visualKind: 0 | 1 | 2;
  name: string;
  cost: number;
  valueScale: number;
  clue: string;
  weights: Record<ItemTier, number>;
}

export interface BoatStage {
  name: string;
  minCash: number;
  iconKind: 0 | 1 | 2 | 3 | 4;
}

export const GAME_CONFIG = {
  boxesPerDay: 2,
  startCash: 800,
  dailyAllowanceFloor: 450,
  window1Ratio: 0.14,
  window2Ratio: 0.34,
  pityLossTrigger: 2,
  canvasWidth: 405,
  canvasHeight: 720
} as const;

export const DAY_RENTS = [1200, 3000, 7500, 18000, 42000] as const;

export function getRentForDay(day: number): number {
  if (day <= DAY_RENTS.length) return DAY_RENTS[day - 1];
  const base = DAY_RENTS[DAY_RENTS.length - 1];
  return Math.round((base * Math.pow(1.75, day - DAY_RENTS.length)) / 100) * 100;
}

export function fmtMoney(val: number): string {
  const abs = Math.abs(Math.round(val)).toLocaleString();
  return val < 0 ? `-¥${abs}` : `¥${abs}`;
}

export function fmtSignedMoney(val: number): string {
  const abs = Math.abs(Math.round(val)).toLocaleString();
  return val < 0 ? `-¥${abs}` : `+¥${abs}`;
}

// 14 paired look-alike items (genuine treasures vs disguised fakes)
export const ITEMS: ItemDef[] = [
  { id: 'ssr_filter', name: '神级海水过滤器', tier: 'jackpot', windowHint: 'rust', baseValue: 34000, tagline: '锈铁框里藏着神级净水核心，逆天改命！', shape: 'filter' },
  { id: 'rust_ac', name: '报废空调外机', tier: 'trash', windowHint: 'rust', baseValue: 90, tagline: '外框像过滤器，里面铜管早被抽空了！', shape: 'ac' },

  { id: 'gold_toilet', name: '24K 纯金马桶', tier: 'jackpot', windowHint: 'gold', baseValue: 22000, tagline: '通体纯金实料，全海最豪横的座驾配件！', shape: 'toilet' },
  { id: 'fake_tub', name: '刷金漆漏水澡盆', tier: 'trash', windowHint: 'gold', baseValue: 80, tagline: '半截刷了亮金漆，底下全是红塑料大裂口！', shape: 'tub' },

  { id: 'gold_bar', name: '沉船实心金砖', tier: 'jackpot', windowHint: 'gold', baseValue: 28000, tagline: '印着 AU999 钢印的沉船实心足金！', shape: 'goldbar' },
  { id: 'choco_gold', name: '金箔包装巧克力', tier: 'trash', windowHint: 'gold', baseValue: 60, tagline: '金纸底下咬开已经泡海发霉了！', shape: 'choco' },

  { id: 'yacht_key', name: '游艇产权钛金箱', tier: 'jackpot', windowHint: 'tech', baseValue: 46000, tagline: '防水钛箱封存游艇地契，直接登顶！', shape: 'key' },
  { id: 'loud_speaker', name: '广场舞霓虹破音响', tier: 'trash', windowHint: 'tech', baseValue: 110, tagline: '青色灯圈很唬人，里面喇叭早烂穿了！', shape: 'speaker' },

  { id: 'vase_ming', name: '深海元代青花瓶', tier: 'rare', windowHint: 'tech', baseValue: 11500, tagline: '釉色完好无暗裂，古董行抢着高价收！', shape: 'vase' },
  { id: 'cheap_pot', name: '十元地摊碎花盆', tier: 'trash', windowHint: 'tech', baseValue: 50, tagline: '边沿画着假青花，底部碎掉印着 10 元！', shape: 'pot' },

  { id: 'gold_watch', name: '船长古董金怀表', tier: 'rare', windowHint: 'gold', baseValue: 8600, tagline: '象牙表盘配金壳，机芯居然还在走！', shape: 'watch' },
  { id: 'fake_trophy', name: '镀金塑料假奖杯', tier: 'trash', windowHint: 'gold', baseValue: 50, tagline: '杯口亮闪闪，底座写着 9.9 包邮！', shape: 'trophy' },

  { id: 'pure_core', name: '双管军用净水芯', tier: 'rare', windowHint: 'tech', baseValue: 9400, tagline: '海面硬通货，过滤淡水一绝！', shape: 'core' },
  { id: 'old_engine', name: '二手三叶船马达', tier: 'normal', windowHint: 'rust', baseValue: 2600, tagline: '外壳斑驳，但螺旋桨和机芯还能转！', shape: 'engine' }
];

// Dynamic box tiers scale up in later days so high rents remain winnable!
export function getBoxTiersForDay(day: number): BoxTierDef[] {
  if (day <= 2) {
    return [
      { id: 'tier_0', visualKind: 0, name: '浅滩海泥团', cost: 350, valueScale: 1.0, clue: '低价试水 · 偶藏真金怀表', weights: { trash: 50, normal: 22, rare: 22, jackpot: 6 } },
      { id: 'tier_1', visualKind: 1, name: '沉船铁锈箱', cost: 1200, valueScale: 1.15, clue: '金属反应强 · 滤芯与青花高发', weights: { trash: 44, normal: 16, rare: 26, jackpot: 14 } },
      { id: 'tier_2', visualKind: 2, name: '深海贝壳宝箱', cost: 3600, valueScale: 1.45, clue: '高风险暴富 · 冲刺过滤器和金砖', weights: { trash: 42, normal: 8, rare: 24, jackpot: 26 } }
    ];
  }
  if (day <= 4) {
    return [
      { id: 'tier_0', visualKind: 0, name: '外海暗礁泥团', cost: 1200, valueScale: 1.15, clue: '稳健过渡 · 保本刷手气', weights: { trash: 48, normal: 20, rare: 22, jackpot: 10 } },
      { id: 'tier_1', visualKind: 1, name: '货轮加密铁箱', cost: 4200, valueScale: 1.45, clue: '高倍硬货区 · 冲刺游艇', weights: { trash: 46, normal: 12, rare: 24, jackpot: 18 } },
      { id: 'tier_2', visualKind: 2, name: '深渊巨型宝库', cost: 11000, valueScale: 1.95, clue: '一锤翻盘 · 天价神物出没', weights: { trash: 44, normal: 6, rare: 22, jackpot: 28 } }
    ];
  }
  const scaleMult = Math.pow(1.45, day - 5);
  return [
    { id: 'tier_0', visualKind: 0, name: '海沟古泥球', cost: Math.round((3200 * scaleMult) / 100) * 100, valueScale: 1.6 * scaleMult, clue: '高阶保底 · 稳凑租金缺口', weights: { trash: 46, normal: 16, rare: 24, jackpot: 14 } },
    { id: 'tier_1', visualKind: 1, name: '沉没金库铁箱', cost: Math.round((9500 * scaleMult) / 100) * 100, valueScale: 2.3 * scaleMult, clue: '神物高发 · 赌翻倍租金', weights: { trash: 44, normal: 10, rare: 24, jackpot: 22 } },
    { id: 'tier_2', visualKind: 2, name: '传奇海王宝箱', cost: Math.round((24000 * scaleMult) / 100) * 100, valueScale: 3.3 * scaleMult, clue: '终极豪赌 · 一锤直上首富', weights: { trash: 42, normal: 4, rare: 20, jackpot: 34 } }
  ];
}

export const BOAT_STAGES: BoatStage[] = [
  { name: '破红塑料澡盆', minCash: 0, iconKind: 0 },
  { name: '加固拼装木筏', minCash: 4500, iconKind: 1 },
  { name: '双发铁皮快艇', minCash: 18000, iconKind: 2 },
  { name: '三层豪华游艇', minCash: 58000, iconKind: 3 },
  { name: '海上黄金皇宫', minCash: 150000, iconKind: 4 }
];

export const HINT_META: Record<
  WindowHint,
  { label: string; dealer1: string; dealer2Up: string; dealer2Down: string; fakeMult1: [number, number]; fakeMult2: [number, number] }
> = {
  gold: {
    label: '窗口露金光！',
    dealer1: '见金了！我先出诚意价收，见好就收还是继续冲？',
    dealer2Up: '金面更大了！我追高加码现结，卖不卖？',
    dealer2Down: '看着有金光，但成色一般，我最多给这价！',
    fakeMult1: [1.8, 2.5],
    fakeMult2: [2.8, 3.9]
  },
  tech: {
    label: '露出青蓝硬货！',
    dealer1: '像净水芯或青花瓷！我出溢价买断，敢再冲一窗吗？',
    dealer2Up: '这品相八成是硬货！我再追价收，快卖给我！',
    dealer2Down: '看着像好东西又怕翻车，我就加到这！',
    fakeMult1: [1.4, 2.0],
    fakeMult2: [2.1, 3.0]
  },
  rust: {
    label: '灰暗铁壳无亮光',
    dealer1: '全是铁皮没见金！给你废铁价回口血，不服再冲？',
    dealer2Up: '虽然没见金但挺压手，我稍微加点收了！',
    dealer2Down: '冲这么大块全是灰铁，只能按废铁算了！',
    fakeMult1: [0.3, 0.5],
    fakeMult2: [0.22, 0.42]
  },
  flaw: {
    label: '糟了！露出破底！',
    dealer1: '露馅啦！底下是破洞/塑料底，只能给废品价！',
    dealer2Up: '都露破绽了别硬撑，拿点零钱走吧！',
    dealer2Down: '刚才不卖吧？现在露破底了，我反悔大砍价！',
    fakeMult1: [0.15, 0.28],
    fakeMult2: [0.08, 0.18]
  }
};

export function getEndTitle(daysSurvived: number, peakCash: number): { title: string; comment: string } {
  if (daysSurvived >= 6 || peakCash >= 150000) return { title: '海王至尊 · 过滤器之神', comment: `硬扛 ${daysSurvived} 天天价租金，全海奸商见你直接跪下！` };
  if (daysSurvived >= 4 || peakCash >= 58000) return { title: '游艇逆袭赌神', comment: `撑过 ${daysSurvived} 天收租高压，眼光毒到奸商发抖！` };
  if (daysSurvived >= 2 || peakCash >= 12000) return { title: '深海反杀老油条', comment: `活过 ${daysSurvived} 天，离换豪华游艇只差一锤！` };
  return { title: '红澡盆终身欠租船长', comment: '第一天房租都没凑够，赶紧再来一局把场子找回来！' };
}
