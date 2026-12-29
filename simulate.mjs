import {
  advanceAfterReveal,
  createInitialState,
  pushToSecondWindow,
  resolveOffer,
  selectBox,
  settleDayRent,
  updateScrubProgress
} from './src/logic.ts';

const N = 1000;
const dayHist = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
let day6Plus = 0;

for (let i = 0; i < N; i++) {
  const s = createInitialState();
  while (s.phase !== 'SUMMARY') {
    if (s.phase === 'PICK') {
      const pick = s.cash >= 4800 ? 'box_big' : s.cash >= 1400 ? 'box_mid' : 'box_small';
      if (!selectBox(s, pick)) {
        s.phase = 'DAY_SETTLE';
        continue;
      }
    }
    if (s.phase === 'SCRUB_1') {
      const h1 = s.currentItem.windowHint;
      updateScrubProgress(s, 0.12, h1);
      // Stage 1: 35% sell immediately if gold, else push to Window 2!
      if (h1 === 'gold' && Math.random() < 0.35) {
        resolveOffer(s, true);
      } else {
        pushToSecondWindow(s);
      }
    }
    if (s.phase === 'SCRUB_2') {
      // Simulate Window 2 revealing flaw on trash items 55% of the time
      const h2 = s.currentItem.tier === 'trash' && Math.random() < 0.55 ? 'flaw' : s.currentItem.windowHint;
      updateScrubProgress(s, 0.28, h2);
      const sell2 = h2 === 'gold' ? Math.random() < 0.55 : h2 === 'tech' ? Math.random() < 0.4 : false;
      resolveOffer(s, sell2);
    }
    if (s.phase === 'REVEAL') advanceAfterReveal(s);
    if (s.phase === 'DAY_SETTLE') settleDayRent(s);
  }
  if (s.daysSurvived >= 6) day6Plus++;
  else dayHist[s.daysSurvived]++;
}

console.log(
  `[1000-Game Survival Sim] Day0(Fail D1): ${(dayHist[0]/10).toFixed(1)}% | D1: ${(dayHist[1]/10).toFixed(1)}% | D2: ${(dayHist[2]/10).toFixed(1)}% | D3: ${(dayHist[3]/10).toFixed(1)}% | D4: ${(dayHist[4]/10).toFixed(1)}% | D5: ${(dayHist[5]/10).toFixed(1)}% | D6+: ${(day6Plus/10).toFixed(1)}%`
);
