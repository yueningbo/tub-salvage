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

export type WindowHint = 'gold' | 'tech' | 'rust';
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
  totalRounds: 7,
  startCash: 1000,
  windowRevealRatio: 0.22,
  pityLossTrigger: 2,
  canvasWidth: 405,
  canvasHeight: 720
} as const;

export const ITEMS: ItemDef[] = [
  {
    id: 'ssr_filter',
    name: '神级海水过滤器',
    tier: 'jackpot',
    windowHint: 'rust',
    baseValue: 36000,
    tagline: '锈壳包神物！阿强梦寐以求的终极逆袭神器！',
    shape: 'filter'
  },
  {
    id: 'gold_toilet',
    name: '24K 纯金马桶',
    tier: 'jackpot',
    windowHint: 'gold',
    baseValue: 22000,
    tagline: '真金实料！坐在上面漂流全海最靓！',
    shape: 'toilet'
  },
  {
    id: 'yacht_key',
    name: '豪华游艇产权证',
    tier: 'jackpot',
    windowHint: 'tech',
    baseValue: 52000,
    tagline: '防水钛盒封存，直接一步登天！',
    shape: 'key'
  },
  {
    id: 'gold_watch',
    name: '船长古董金表',
    tier: 'rare',
    windowHint: 'gold',
    baseValue: 7800,
    tagline: '机芯还在走，硬通货稳赚不赔！',
    shape: 'watch'
  },
  {
    id: 'pure_core',
    name: '军用级净水滤芯',
    tier: 'rare',
    windowHint: 'tech',
    baseValue: 9200,
    tagline: '海面上万人疯抢的救命硬货！',
    shape: 'core'
  },
  {
    id: 'old_engine',
    name: '二手船用马达',
    tier: 'normal',
    baseValue: 2400,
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
    tagline: '表面刷了一层金粉，砸开还是破塑料盆！',
    shape: 'tub'
  },
  {
    id: 'fake_trophy',
    name: '拼夕夕镀金塑料杯',
    tier: 'trash',
    windowHint: 'gold',
    baseValue: 50,
    tagline: '开窗金光闪闪，一锤下去全是塑料渣！',
    shape: 'trophy'
  },
  {
    id: 'loud_speaker',
    name: '大妈广场舞破音响',
    tier: 'trash',
    windowHint: 'tech',
    baseValue: 110,
    tagline: '泡水还在唱最炫民族风，吵得脑仁疼！',
    shape: 'speaker'
  },
  {
    id: 'rust_ac',
    name: '死沉的报废空调外机',
    tier: 'trash',
    windowHint: 'rust',
    baseValue: 90,
    tagline: '死沉死沉，拆开连铜管都被人抽走了！',
    shape: 'ac'
  }
];

export const BOX_TIERS: BoxTierDef[] = [
  {
    id: 'box_small',
    name: '浅滩海泥团',
    cost: 300,
    clue: '便宜试水 · 偶尔藏着漏网真金',
    weights: { trash: 46, normal: 24, rare: 22, jackpot: 8 }
  },
  {
    id: 'box_mid',
    name: '沉船铁锈箱',
    cost: 1200,
    clue: '金属反应强 · 净水芯高发区',
    weights: { trash: 38, normal: 18, rare: 28, jackpot: 16 }
  },
  {
    id: 'box_big',
    name: '深海巨无霸盲盒',
    cost: 4200,
    clue: '一刀穷一刀富 · 大概率暴富或血崩',
    weights: { trash: 34, normal: 10, rare: 24, jackpot: 32 }
  }
];

export const BOAT_STAGES: BoatStage[] = [
  { name: '破红塑料澡盆', minCash: 0, slogan: '受尽白眼，全靠双手划水' },
  { name: '加固拼装木筏', minCash: 4500, slogan: '终于不用脚堵漏水眼了' },
  { name: '双发铁皮快艇', minCash: 16000, slogan: '引擎一响，隔壁老王看傻' },
  { name: '三层豪华游艇', minCash: 50000, slogan: '实现净水自由，走上人生巅峰' },
  { name: '海上黄金皇宫', minCash: 120000, slogan: '三十年河东河西，全海首富！' }
];

export const HINT_META: Record<WindowHint, { label: string; color: string; dealerLine: string; multRange: [number, number] }> = {
  gold: {
    label: '开窗露金光！',
    color: '#FFC53D',
    dealerLine: '卧槽露金了！兄弟我高价现结买断，卖不卖？！',
    multRange: [2.6, 4.4]
  },
  tech: {
    label: '露出精密金属角！',
    color: '#36CFC9',
    dealerLine: '看着像净水器零件！我出个稳妥溢价收，见好就收？',
    multRange: [1.5, 2.5]
  },
  rust: {
    label: '黑乎乎全是铁锈…',
    color: '#A8B5BF',
    dealerLine: '切垮咯全是锈皮！我按废铁价给你回口血，卖不卖？',
    multRange: [0.25, 0.5]
  }
};

export function getEndTitle(finalCash: number, discoveredIds: number): { title: string; comment: string } {
  if (finalCash >= 120000) return { title: '海王至尊 · 过滤器之神', comment: '击败 99% 打捞客，红澡盆被你供进了博物馆！' };
  if (finalCash >= 50000) return { title: '游艇逆袭王', comment: '击败 91% 玩家，成功告别塑料澡盆喝上纯净水！' };
  if (finalCash >= 16000) return { title: '深海老油条', comment: '击败 74% 玩家，奸商见了你都要绕道走！' };
  if (finalCash >= 4500) return { title: '木筏小老板', comment: '小赚一笔，离海水过滤器就差亿点点运气。' };
  if (finalCash >= 300) return { title: '人类高质量描边船长', comment: `开了 ${discoveredIds} 种盲盒，勉强保住心爱的红澡盆。` };
  return { title: '红澡盆终身荣誉船长', comment: '裤衩都赔给黑市贩子了，建议立刻再来一局翻身！' };
}
