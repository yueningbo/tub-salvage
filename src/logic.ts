import {
  BOAT_STAGES,
  GAME_CONFIG,
  HINT_META,
  ITEMS,
  fmtMoney,
  getBoxTiersForDay,
  getRentForDay
} from './config.ts';
import type { BoatStage, BoxTierDef, ItemDef, ItemTier, WindowHint } from './config.ts';

export type Phase = 'PICK' | 'SCRUB_1' | 'OFFER_1' | 'SCRUB_2' | 'OFFER_2' | 'REVEAL' | 'DAY_SETTLE' | 'SUMMARY';

export interface RoundOutcome {
  action: 'SOLD_WINDOW_1' | 'SOLD_WINDOW_2' | 'SMASHED_ALL';
  costPaid: number;
  payout: number;
  netProfit: number;
  dealerOffer: number;
  trueValue: number;
  verdictTitle: string;
  verdictSub: string;
  isPositiveMood: boolean;
}

export interface GameState {
  phase: Phase;
  day: number;
  daysSurvived: number;
  boxInDay: number;
  rentDue: number;
  cash: number;
  peakCash: number;
  lossStreak: number;
  rageFreeNext: boolean;
  showCodex: boolean;
  currentBox: BoxTierDef | null;
  currentCostPaid: number;
  currentItem: ItemDef | null;
  itemRotationDeg: number;
  seenHint: WindowHint;
  trueValue: number;
  offer1: number;
  dealerOffer: number;
  offerDelta: number;
  scrubProgress: number;
  outcome: RoundOutcome | null;
  discovered: Set<string>;
  recentItemIds: string[];
}

export function createInitialState(): GameState {
  return {
    phase: 'PICK',
    day: 1,
    daysSurvived: 0,
    boxInDay: 1,
    rentDue: getRentForDay(1),
    cash: GAME_CONFIG.startCash,
    peakCash: GAME_CONFIG.startCash,
    lossStreak: 0,
    rageFreeNext: false,
    showCodex: false,
    currentBox: null,
    currentCostPaid: 0,
    currentItem: null,
    itemRotationDeg: 0,
    seenHint: 'rust',
    trueValue: 0,
    offer1: 0,
    dealerOffer: 0,
    offerDelta: 0,
    scrubProgress: 0,
    outcome: null,
    discovered: new Set<string>(),
    recentItemIds: []
  };
}

export function getCurrentBoat(cash: number): BoatStage {
  let current = BOAT_STAGES[0];
  for (const stage of BOAT_STAGES) {
    if (cash >= stage.minCash) current = stage;
  }
  return current;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickItemForBox(box: BoxTierDef, day: number, boxInDay: number, rageMode: boolean, recentIds: string[]): ItemDef {
  if (day === 1 && boxInDay === 1 && !rageMode) {
    const r1 = ITEMS.filter(i => i.id === 'gold_watch' || i.id === 'fake_tub' || i.id === 'vase_ming');
    return r1[Math.floor(Math.random() * r1.length)];
  }
  let pool: ItemDef[];
  if (rageMode) {
    pool = ITEMS.filter(i => i.tier === 'jackpot' || i.tier === 'rare');
  } else {
    const w = box.weights;
    const total = w.trash + w.normal + w.rare + w.jackpot;
    let roll = Math.random() * total;
    let chosenTier: ItemTier = 'trash';
    for (const tier of ['trash', 'normal', 'rare', 'jackpot'] as ItemTier[]) {
      if (roll < w[tier]) { chosenTier = tier; break; }
      roll -= w[tier];
    }
    pool = ITEMS.filter(i => i.tier === chosenTier);
  }
  // Avoid back-to-back identical items
  const fresh = pool.filter(i => !recentIds.includes(i.id));
  const finalPool = fresh.length > 0 ? fresh : pool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export function selectBox(state: GameState, boxId: string): boolean {
  if (state.phase !== 'PICK') return false;
  const tiers = getBoxTiersForDay(state.day);
  const box = tiers.find(b => b.id === boxId);
  if (!box) return false;

  const actualCost = state.rageFreeNext ? 0 : box.cost;
  if (state.cash < actualCost) return false;

  const wasRage = state.rageFreeNext;
  state.cash -= actualCost;
  state.rageFreeNext = false;
  state.currentBox = box;
  state.currentCostPaid = actualCost;

  const item = pickItemForBox(box, state.day, state.boxInDay, wasRage, state.recentItemIds);
  state.currentItem = item;
  state.recentItemIds = [...state.recentItemIds.slice(-2), item.id];
  state.itemRotationDeg = [0, 90, 180, 270][Math.floor(Math.random() * 4)];

  state.trueValue = Math.max(30, Math.round((item.baseValue * box.valueScale * randRange(0.9, 1.2)) / 10) * 10);
  state.seenHint = item.windowHint;
  state.offer1 = 0;
  state.dealerOffer = 0;
  state.offerDelta = 0;
  state.scrubProgress = 0;
  state.outcome = null;
  state.phase = 'SCRUB_1';
  return true;
}

// Shrewd dealer pricing:
// - Genuine items: dealer bids 38%-52% (W1) / 68%-84% (W2) of true value -> smashing ALL-IN always has real upside!
// - Disguised trash: if player exposes ONLY gold/tech without flaw, dealer gets fooled and bids 1.8x-3.8x cost -> selling traps the dealer!
function calcShrewdOffer(state: GameState, hint: WindowHint, stage: 1 | 2): number {
  const item = state.currentItem!;
  const box = state.currentBox!;
  const isGenuine = item.tier !== 'trash';

  if (hint === 'flaw') {
    const cap = Math.max(40, Math.round((box.cost * randRange(stage === 1 ? 0.14 : 0.08, stage === 1 ? 0.24 : 0.16)) / 10) * 10);
    return isGenuine ? Math.min(cap, Math.round(state.trueValue * 0.25)) : cap;
  }

  if (isGenuine) {
    if (hint === 'rust') {
      const rustBid = Math.max(80, Math.round((box.cost * randRange(stage === 1 ? 0.32 : 0.25, stage === 1 ? 0.5 : 0.44)) / 10) * 10);
      return Math.min(rustBid, Math.round(state.trueValue * 0.78));
    }
    const [lo, hi] = stage === 1 ? [0.36, 0.52] : [0.68, 0.84];
    const offer = Math.round((state.trueValue * randRange(lo, hi)) / 10) * 10;
    return Math.max(80, Math.min(offer, Math.round(state.trueValue * 0.86)));
  } else {
    // Disguised fake fooled the dealer!
    const meta = HINT_META[hint];
    const anchor = Math.max(box.cost, 450);
    const [lo, hi] = stage === 1 ? meta.fakeMult1 : meta.fakeMult2;
    return Math.max(60, Math.round((anchor * randRange(lo, hi)) / 10) * 10);
  }
}

export function updateScrubProgress(state: GameState, ratio: number, observedHint?: WindowHint): 'OPENED_1' | 'OPENED_2' | null {
  if (state.phase !== 'SCRUB_1' && state.phase !== 'SCRUB_2') return null;
  state.scrubProgress = Math.min(1, Math.max(state.scrubProgress, ratio));

  if (state.phase === 'SCRUB_1' && state.scrubProgress >= GAME_CONFIG.window1Ratio && state.currentBox) {
    state.seenHint = observedHint || state.seenHint;
    state.offer1 = calcShrewdOffer(state, state.seenHint, 1);
    state.dealerOffer = state.offer1;
    state.offerDelta = 0;
    state.phase = 'OFFER_1';
    return 'OPENED_1';
  }

  if (state.phase === 'SCRUB_2' && state.scrubProgress >= GAME_CONFIG.window2Ratio && state.currentBox) {
    state.seenHint = observedHint || state.seenHint;
    let raw2 = calcShrewdOffer(state, state.seenHint, 2);
    if ((state.seenHint === 'gold' || state.seenHint === 'tech') && raw2 <= state.offer1) {
      if (state.currentItem!.tier !== 'trash') {
        raw2 = Math.min(Math.round(state.trueValue * 0.86), Math.max(state.offer1 + 50, Math.round(state.trueValue * 0.76)));
      } else {
        raw2 = Math.max(state.offer1 + 50, Math.round(state.offer1 * 1.45));
      }
    }
    state.dealerOffer = raw2;
    state.offerDelta = state.dealerOffer - state.offer1;
    state.phase = 'OFFER_2';
    return 'OPENED_2';
  }
  return null;
}

export function pushToSecondWindow(state: GameState): boolean {
  if (state.phase !== 'OFFER_1') return false;
  state.phase = 'SCRUB_2';
  return true;
}

export function resolveOffer(state: GameState, sellNow: boolean): RoundOutcome | null {
  if ((state.phase !== 'OFFER_1' && state.phase !== 'OFFER_2') || !state.currentItem) return null;

  const isStage1 = state.phase === 'OFFER_1';
  const payout = sellNow ? state.dealerOffer : state.trueValue;
  const netProfit = payout - state.currentCostPaid;
  state.cash += payout;
  if (state.cash > state.peakCash) state.peakCash = state.cash;
  state.discovered.add(state.currentItem.id);

  if (netProfit < 0) {
    state.lossStreak += 1;
    if (state.lossStreak >= GAME_CONFIG.pityLossTrigger) {
      state.rageFreeNext = true;
      state.lossStreak = 0;
    }
  } else {
    state.lossStreak = 0;
  }

  let verdictTitle = '';
  let verdictSub = '';
  let isPositiveMood = netProfit >= 0;

  if (sellNow) {
    if (state.dealerOffer >= state.trueValue) {
      verdictTitle = '神级逃顶！反杀坑哭奸商！';
      verdictSub = `里面只是【${state.currentItem.name}】（真值 ${fmtMoney(state.trueValue)}），你多宰了 ${fmtMoney(state.dealerOffer - state.trueValue)}！`;
      isPositiveMood = true;
    } else {
      verdictTitle = '拍断大腿！卖早了！';
      verdictSub = `里面竟是【${state.currentItem.name}】（真值 ${fmtMoney(state.trueValue)}），少赚 ${fmtMoney(state.trueValue - state.dealerOffer)}！`;
      isPositiveMood = netProfit > 0;
    }
  } else {
    if (netProfit > 0) {
      verdictTitle = state.trueValue >= 15000 ? '一锤暴富！直接吃满全场！' : '赌赢了！真货全归你！';
      verdictSub = state.currentItem.tagline;
      isPositiveMood = true;
    } else {
      const peakOffer = Math.max(state.offer1, state.dealerOffer);
      verdictTitle = '一锤切垮！血本无归！';
      verdictSub = peakOffer > state.currentCostPaid
        ? `刚才贩子出过 ${fmtMoney(peakOffer)} 你没卖，砸开只值 ${fmtMoney(state.trueValue)}！`
        : `${state.currentItem.tagline}`;
      isPositiveMood = false;
    }
  }

  const outcome: RoundOutcome = {
    action: sellNow ? (isStage1 ? 'SOLD_WINDOW_1' : 'SOLD_WINDOW_2') : 'SMASHED_ALL',
    costPaid: state.currentCostPaid,
    payout,
    netProfit,
    dealerOffer: state.dealerOffer,
    trueValue: state.trueValue,
    verdictTitle,
    verdictSub,
    isPositiveMood
  };
  state.outcome = outcome;
  state.phase = 'REVEAL';
  return outcome;
}

export function advanceAfterReveal(state: GameState): void {
  if (state.phase !== 'REVEAL') return;
  const minBox = getBoxTiersForDay(state.day)[0].cost;
  const cannotAffordMore = state.cash < minBox && !state.rageFreeNext;
  if (state.boxInDay >= GAME_CONFIG.boxesPerDay || cannotAffordMore) {
    state.phase = 'DAY_SETTLE';
  } else {
    state.boxInDay += 1;
    state.currentBox = null;
    state.currentItem = null;
    state.outcome = null;
    state.phase = 'PICK';
  }
}

export function settleDayRent(state: GameState): 'SURVIVED' | 'EVICTED' {
  if (state.phase !== 'DAY_SETTLE') return 'EVICTED';
  if (state.cash >= state.rentDue) {
    state.cash -= state.rentDue;
    const nextMinBox = getBoxTiersForDay(state.day + 1)[0].cost;
    const floor = Math.max(GAME_CONFIG.dailyAllowanceFloor, nextMinBox);
    if (state.cash < floor) state.cash = floor;
    state.daysSurvived = state.day;
    state.day += 1;
    state.boxInDay = 1;
    state.rentDue = getRentForDay(state.day);
    state.currentBox = null;
    state.currentItem = null;
    state.outcome = null;
    state.phase = 'PICK';
    return 'SURVIVED';
  }
  state.phase = 'SUMMARY';
  return 'EVICTED';
}
