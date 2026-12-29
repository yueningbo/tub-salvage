import {
  BOAT_STAGES,
  BOX_TIERS,
  GAME_CONFIG,
  HINT_META,
  ITEMS
} from './config.ts';
import type { BoatStage, BoxTierDef, ItemDef, ItemTier } from './config.ts';

export type Phase = 'PICK' | 'SCRUB' | 'OFFER' | 'REVEAL' | 'SUMMARY';

export interface RoundOutcome {
  action: 'SOLD_WINDOW' | 'SMASHED_ALL';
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
  round: number;
  cash: number;
  peakCash: number;
  lossStreak: number;
  rageFreeNext: boolean;
  currentBox: BoxTierDef | null;
  currentCostPaid: number;
  currentItem: ItemDef | null;
  seenHint: 'gold' | 'tech' | 'rust';
  trueValue: number;
  dealerOffer: number;
  scrubProgress: number;
  outcome: RoundOutcome | null;
  discovered: Set<string>;
}

export function createInitialState(): GameState {
  return {
    phase: 'PICK',
    round: 1,
    cash: GAME_CONFIG.startCash,
    peakCash: GAME_CONFIG.startCash,
    lossStreak: 0,
    rageFreeNext: false,
    currentBox: null,
    currentCostPaid: 0,
    currentItem: null,
    seenHint: 'rust',
    trueValue: 0,
    dealerOffer: 0,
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

export function getNextBoat(cash: number): BoatStage | null {
  for (const stage of BOAT_STAGES) {
    if (stage.minCash > cash) return stage;
  }
  return null;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickItemForBox(box: BoxTierDef, round: number, rageMode: boolean): ItemDef {
  // Round 1 onboarding hook: always show a gold-window item (60% real gold watch, 40% fake gold tub) for instant drama!
  if (round === 1 && !rageMode) {
    const r1Pool = ITEMS.filter(i => i.id === 'gold_watch' || i.id === 'fake_tub' || i.id === 'pure_core');
    return r1Pool[Math.floor(Math.random() * r1Pool.length)];
  }

  // Rage pity mode: guaranteed rare or jackpot!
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

  const item = pickItemForBox(box, state.round, wasRage);
  state.currentItem = item;

  const tierScale = box.id === 'box_big' ? 1.35 : box.id === 'box_mid' ? 1.1 : 1.0;
  state.trueValue = Math.max(30, Math.round((item.baseValue * tierScale * randRange(0.85, 1.22)) / 10) * 10);
  state.seenHint = item.windowHint;
  state.dealerOffer = 0;

  state.scrubProgress = 0;
  state.outcome = null;
  state.phase = 'SCRUB';
  return true;
}

export function applyObservedWindowHint(state: GameState, observedHint: 'gold' | 'tech' | 'rust'): void {
  if (!state.currentBox) return;
  state.seenHint = observedHint;
  const hint = HINT_META[observedHint];
  const baseAnchor = Math.max(state.currentBox.cost, 500);
  state.dealerOffer = Math.max(60, Math.round((baseAnchor * randRange(hint.multRange[0], hint.multRange[1])) / 10) * 10);
}

export function updateScrubProgress(state: GameState, ratio: number, observedHint?: 'gold' | 'tech' | 'rust'): boolean {
  if (state.phase !== 'SCRUB') return false;
  state.scrubProgress = Math.min(1, Math.max(state.scrubProgress, ratio));
  if (state.scrubProgress >= GAME_CONFIG.windowRevealRatio) {
    applyObservedWindowHint(state, observedHint || state.seenHint);
    state.phase = 'OFFER';
    return true;
  }
  return false;
}

export function resolveOffer(state: GameState, sellAtWindow: boolean): RoundOutcome | null {
  if (state.phase !== 'OFFER' || !state.currentItem) return null;

  const payout = sellAtWindow ? state.dealerOffer : state.trueValue;
  const netProfit = payout - state.currentCostPaid;
  state.cash += payout;
  if (state.cash > state.peakCash) state.peakCash = state.cash;
  state.discovered.add(state.currentItem.id);

  // Loss streak & Rage pity calculation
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

  if (sellAtWindow) {
    if (state.dealerOffer >= state.trueValue) {
      const saved = state.dealerOffer - state.trueValue;
      verdictTitle = '神级逃顶！成功坑哭奸商！';
      verdictSub = `里面其实是【${state.currentItem.name}】（仅值 ¥${state.trueValue}），你多赚了 ¥${saved}！`;
    } else {
      const missed = state.trueValue - state.dealerOffer;
      verdictTitle = '拍断大腿！卖早了！！';
      verdictSub = `里面竟是【${state.currentItem.name}】（真值 ¥${state.trueValue}），少赚了 ¥${missed}！`;
    }
  } else {
    if (state.trueValue >= state.dealerOffer && netProfit > 0) {
      verdictTitle = state.trueValue >= 15000 ? '一锤暴富！逆天出奇迹！' : '赌对了！身价暴涨！';
      verdictSub = `${state.currentItem.tagline}`;
    } else {
      verdictTitle = '一锤切垮！底裤赔光！';
      verdictSub = `刚才贩子出 ¥${state.dealerOffer} 你不卖，砸开只值 ¥${state.trueValue}！`;
    }
  }

  const outcome: RoundOutcome = {
    action: sellAtWindow ? 'SOLD_WINDOW' : 'SMASHED_ALL',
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

export function advanceNextRound(state: GameState): void {
  if (state.phase !== 'REVEAL') return;
  const minBoxCost = BOX_TIERS[0].cost;
  const broke = state.cash < minBoxCost && !state.rageFreeNext;

  if (state.round >= GAME_CONFIG.totalRounds || broke) {
    state.phase = 'SUMMARY';
  } else {
    state.round += 1;
    state.currentBox = null;
    state.currentItem = null;
    state.outcome = null;
    state.phase = 'PICK';
  }
}
