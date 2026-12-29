import { getBoxTiersForDay } from './src/config.ts';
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
let genuineOverbidBugs = 0;

for (let i = 0; i < N; i++) {
  const s = createInitialState();
  while (s.phase !== 'SUMMARY') {
    if (s.phase === 'PICK') {
      const tiers = getBoxTiersForDay(s.day);
      let chosen = tiers[0];
      for (const t of tiers) {
        if (s.cash >= t.cost || s.rageFreeNext) chosen = t;
      }
      if (!selectBox(s, chosen.id)) {
        s.phase = 'DAY_SETTLE';
        continue;
      }
    }
    if (s.phase === 'SCRUB_1') {
      const h1 = s.currentItem.windowHint;
      updateScrubProgress(s, 0.16, h1);
      if (s.currentItem.tier !== 'trash' && s.dealerOffer > s.trueValue) genuineOverbidBugs++;
      if (h1 === 'gold' && Math.random() < 0.35) {
        resolveOffer(s, true);
      } else {
        pushToSecondWindow(s);
      }
    }
    if (s.phase === 'SCRUB_2') {
      const h2 = s.currentItem.tier === 'trash' && Math.random() < 0.55 ? 'flaw' : s.currentItem.windowHint;
      updateScrubProgress(s, 0.38, h2);
      if (s.currentItem.tier !== 'trash' && s.dealerOffer > s.trueValue) genuineOverbidBugs++;
      const sell2 = h2 === 'gold' ? Math.random() < 0.45 : h2 === 'tech' ? Math.random() < 0.35 : false;
      resolveOffer(s, sell2);
    }
    if (s.phase === 'REVEAL') advanceAfterReveal(s);
    if (s.phase === 'DAY_SETTLE') settleDayRent(s);
  }
  if (s.daysSurvived >= 6) day6Plus++;
  else dayHist[s.daysSurvived]++;
}

console.log(
  `[1000-Game v0.3 Sim] FailD1: ${(dayHist[0]/10).toFixed(1)}% | D1: ${(dayHist[1]/10).toFixed(1)}% | D2: ${(dayHist[2]/10).toFixed(1)}% | D3: ${(dayHist[3]/10).toFixed(1)}% | D4: ${(dayHist[4]/10).toFixed(1)}% | D5: ${(dayHist[5]/10).toFixed(1)}% | D6+: ${(day6Plus/10).toFixed(1)}% | GenuineOverbidBugs: ${genuineOverbidBugs}`
);
