import {
  BOAT_STAGES,
  BOX_TIERS,
  GAME_CONFIG,
  HINT_META,
  ITEMS,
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
    discovered: new Set<string>()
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

function pickItemForBox(box: BoxTierDef, day: number, boxInDay: number, rageMode: boolean): ItemDef {
  // Day 1 Box 1 hook: dramatic gold-window pool so player feels instant tension
  if (day === 1 && boxInDay === 1 && !rageMode) {
    const r1Pool = ITEMS.filter(i => i.id === 'gold_watch' || i.id === 'fake_tub' || i.id === 'pure_core');
    return r1Pool[Math.floor(Math.random() * r1Pool.length)];
  }
  if (rageMode) {
    const luckyPool = ITEMS.filter(i => i.tier === 'jackpot' || i.tier === 'rare');
    return luckyPool[Math.floor(Math.random() * luckyPool.length)];
  }

  const w = box.weights;
  const total = w.trash + w.normal + w.rare + w.jackpot;
  let roll = Math.random() * total;
  let chosenTier: ItemTier = 'trash';
  for (const tier of ['trash', 'normal', 'rare', 'jackpot'] as ItemTier[]) {
    if (roll < w[tier]) {
      chosenTier = tier;
      break;
    }
    roll -= w[tier];
  }
  const pool = ITEMS.filter(i => i.tier === chosenTier);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function selectBox(state: GameState, boxId: string): boolean {
  if (state.phase !== 'PICK') return false;
  const box = BOX_TIERS.find(b => b.id === boxId);
  if (!box) return false;

  const actualCost = state.rageFreeNext ? 0 : box.cost;
  if (state.cash < actualCost) return false;

  const wasRage = state.rageFreeNext;
  state.cash -= actualCost;
  state.rageFreeNext = false;
  state.currentBox = box;
  state.currentCostPaid = actualCost;

  const item = pickItemForBox(box, state.day, state.boxInDay, wasRage);
  state.currentItem = item;
  state.itemRotationDeg = [0, 90, 180, 270][Math.floor(Math.random() * 4)];

  const tierScale = box.id === 'box_big' ? 1.4 : box.id === 'box_mid' ? 1.12 : 1.0;
  state.trueValue = Math.max(30, Math.round((item.baseValue * tierScale * randRange(0.88, 1.22)) / 10) * 10);
  state.seenHint = item.windowHint;
  state.offer1 = 0;
  state.dealerOffer = 0;
  state.offerDelta = 0;
  state.scrubProgress = 0;
  state.outcome = null;
  state.phase = 'SCRUB_1';
  return true;
}

function calcOffer(cost: number, hint: WindowHint, stage: 1 | 2): number {
  const meta = HINT_META[hint];
  const anchor = Math.max(cost, 500);
  const [lo, hi] = stage === 1 ? meta.mult1 : meta.mult2;
  return Math.max(40, Math.round((anchor * randRange(lo, hi)) / 10) * 10);
}

export function updateScrubProgress(state: GameState, ratio: number, observedHint?: WindowHint): 'OPENED_1' | 'OPENED_2' | null {
  if (state.phase !== 'SCRUB_1' && state.phase !== 'SCRUB_2') return null;
  state.scrubProgress = Math.min(1, Math.max(state.scrubProgress, ratio));

  if (state.phase === 'SCRUB_1' && state.scrubProgress >= GAME_CONFIG.window1Ratio && state.currentBox) {
    state.seenHint = observedHint || state.seenHint;
    state.offer1 = calcOffer(state.currentBox.cost, state.seenHint, 1);
    state.dealerOffer = state.offer1;
    state.offerDelta = 0;
    state.phase = 'OFFER_1';
    return 'OPENED_1';
  }

  if (state.phase === 'SCRUB_2' && state.scrubProgress >= GAME_CONFIG.window2Ratio && state.currentBox) {
    state.seenHint = observedHint || state.seenHint;
    const raw2 = calcOffer(state.currentBox.cost, state.seenHint, 2);
    // Ensure clear dramatic escalation or sharp crash relative to Offer 1!
    if (state.seenHint === 'gold' || state.seenHint === 'tech') {
      state.dealerOffer = Math.max(raw2, Math.round((state.offer1 * 1.45) / 10) * 10);
    } else if (state.seenHint === 'flaw') {
      state.dealerOffer = Math.min(raw2, Math.max(40, Math.round((state.offer1 * 0.25) / 10) * 10));
    } else {
      state.dealerOffer = raw2;
    }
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
  if (sellNow) {
    if (state.dealerOffer >= state.trueValue) {
      verdictTitle = isStage1 ? '一窗逃顶！完美坑哭奸商！' : '二窗高位套现！奸商当场崩溃！';
      verdictSub = `里面其实是【${state.currentItem.name}】（真值 ¥${state.trueValue}），你多宰了 ¥${state.dealerOffer - state.trueValue}！`;
    } else {
      verdictTitle = '拍断大腿！卖早血亏！！';
      verdictSub = `里面竟是【${state.currentItem.name}】（真值 ¥${state.trueValue}），少赚 ¥${state.trueValue - state.dealerOffer}！`;
    }
  } else {
    if (state.trueValue >= state.dealerOffer && netProfit > 0) {
      verdictTitle = state.trueValue >= 15000 ? '一锤逆天！全海震惊！' : '顶住诱惑赌赢了！';
      verdictSub = state.currentItem.tagline;
    } else {
      verdictTitle = '贪心切垮！底裤赔穿！';
      verdictSub = `刚才贩子最高出过 ¥${Math.max(state.offer1, state.dealerOffer)} 你不卖，砸开只值 ¥${state.trueValue}！`;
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
    verdictSub
  };

  state.outcome = outcome;
  state.phase = 'REVEAL';
  return outcome;
}

export function advanceAfterReveal(state: GameState): void {
  if (state.phase !== 'REVEAL') return;
  const minBox = BOX_TIERS[0].cost;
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
    // Prevent dead-end after paying rent: keep minimum starter allowance
    if (state.cash < GAME_CONFIG.dailyAllowanceFloor) {
      state.cash = GAME_CONFIG.dailyAllowanceFloor;
    }
    state.daysSurvived = state.day;
    state.day += 1;
    state.boxInDay = 1;
    state.rentDue = getRentForDay(state.day);
    state.currentBox = null;
    state.currentItem = null;
    state.outcome = null;
    state.phase = 'PICK';
    return 'SURVIVED';
  } else {
    state.phase = 'SUMMARY';
    return 'EVICTED';
  }
}
