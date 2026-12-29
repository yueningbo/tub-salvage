import { createInitialState, selectBox, updateScrubProgress, resolveOffer, advanceNextRound } from './src/logic.ts';

const N = 1000;
let fastBoat = 0;
let yacht = 0;
let broke = 0;
let rageCount = 0;

let palace = 0;

for (let i = 0; i < N; i++) {
  const s = createInitialState();
  while (s.phase !== 'SUMMARY') {
    const pick = s.cash >= 4800 ? 'box_big' : s.cash >= 1400 ? 'box_mid' : 'box_small';
    if (!selectBox(s, pick)) break;
    updateScrubProgress(s, 0.25);
    const hint = s.currentItem.windowHint;
    const sell = hint === 'gold' ? Math.random() < 0.6 : hint === 'tech' ? Math.random() < 0.45 : Math.random() < 0.15;
    resolveOffer(s, sell);
    if (s.rageFreeNext) rageCount++;
    advanceNextRound(s);
  }
  if (s.cash < 350) broke++;
  if (s.cash >= 18000) fastBoat++;
  if (s.cash >= 58000) yacht++;
  if (s.cash >= 135000) palace++;
}

console.log(`[1000-Game Balance Sim] FastBoat(>=18k): ${(fastBoat / 10).toFixed(1)}% | Yacht(>=58k): ${(yacht / 10).toFixed(1)}% | Palace(>=135k): ${(palace / 10).toFixed(1)}% | Broke: ${(broke / 10).toFixed(1)}% | Avg Rage: ${(rageCount / N).toFixed(2)}`);
