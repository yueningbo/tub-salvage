import { createInitialState, selectBox, updateScrubProgress, resolveOffer, advanceNextRound } from './src/logic.ts';

const N = 1000;
let fastBoat = 0;
let yacht = 0;
let broke = 0;
let rageCount = 0;

for (let i = 0; i < N; i++) {
  const s = createInitialState();
  while (s.phase !== 'SUMMARY') {
    const pick = s.cash >= 4200 ? 'box_big' : s.cash >= 1200 ? 'box_mid' : 'box_small';
    if (!selectBox(s, pick)) break;
    updateScrubProgress(s, 0.25);
    // Smart player strategy: sell gold window 60% of the time, smash rust window 85% of the time
    const hint = s.currentItem.windowHint;
    const sell = hint === 'gold' ? Math.random() < 0.6 : hint === 'tech' ? Math.random() < 0.45 : Math.random() < 0.15;
    resolveOffer(s, sell);
    if (s.rageFreeNext) rageCount++;
    advanceNextRound(s);
  }
  if (s.cash < 300) broke++;
  if (s.cash >= 16000) fastBoat++;
  if (s.cash >= 50000) yacht++;
}

console.log(`[1000-Game Balance Sim] FastBoat(>=16k): ${(fastBoat / 10).toFixed(1)}% | Yacht(>=50k): ${(yacht / 10).toFixed(1)}% | Broke: ${(broke / 10).toFixed(1)}% | Avg Rage Triggers: ${(rageCount / N).toFixed(2)}`);
