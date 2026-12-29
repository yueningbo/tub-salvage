import { SFX } from './audio.ts';
import { GAME_CONFIG, PALETTE, fmtMoney, fmtSignedMoney, getEndTitle } from './config.ts';
import {
  advanceAfterReveal,
  createInitialState,
  getCurrentBoat,
  pushToSecondWindow,
  resolveOffer,
  selectBox,
  settleDayRent,
  updateScrubProgress
} from './logic.ts';
import { GameRenderer } from './render.ts';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
canvas.width = GAME_CONFIG.canvasWidth;
canvas.height = GAME_CONFIG.canvasHeight;

const renderer = new GameRenderer(canvas);
let state = createInitialState();
let isPointerDown = false;
let tick = 0;

function toCanvasCoords(clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * GAME_CONFIG.canvasWidth,
    y: ((clientY - rect.top) / rect.height) * GAME_CONFIG.canvasHeight
  };
}

function handleTap(cx: number, cy: number): void {
  for (const zone of renderer.hitZones) {
    if (cx >= zone.x && cx <= zone.x + zone.w && cy >= zone.y && cy <= zone.y + zone.h) {
      if (zone.id === 'act:codex') {
        SFX.click();
        renderer.fx.clearFloats();
        state.showCodex = true;
        return;
      }
      if (zone.id === 'act:codex_close') {
        SFX.click();
        state.showCodex = false;
        return;
      }

      if (zone.id.startsWith('pick:')) {
        const boxId = zone.id.slice(5);
        if (selectBox(state, boxId) && state.currentItem && state.currentBox) {
          SFX.click();
          renderer.fx.clearFloats();
          renderer.fx.prepareBox(state.currentBox.visualKind, state.currentItem, state.itemRotationDeg);
        }
        return;
      }

      if (zone.id === 'act:window2') {
        if (pushToSecondWindow(state)) {
          SFX.click();
          renderer.fx.triggerFeedback(6, PALETTE.gold, '加码冲第 2 窗！', PALETTE.gold, 428);
        }
        return;
      }

      if (zone.id === 'act:sell') {
        const out = resolveOffer(state, true);
        if (out) {
          if (out.dealerOffer >= out.trueValue) {
            SFX.jackpot();
            renderer.fx.triggerFeedback(8, PALETTE.green, `套现 ${fmtSignedMoney(out.payout)}`, PALETTE.green, 428);
          } else {
            SFX.fail();
            renderer.fx.triggerFeedback(10, PALETTE.gold, `卖早了！真值 ${fmtMoney(out.trueValue)}`, PALETTE.gold, 428);
          }
        }
        return;
      }

      if (zone.id === 'act:smash') {
        SFX.smash();
        const out = resolveOffer(state, false);
        if (out) {
          if (out.netProfit > 0 && out.trueValue >= 7000) {
            SFX.jackpot();
            renderer.fx.triggerFeedback(16, PALETTE.gold, `暴富 ${fmtSignedMoney(out.payout)}!`, PALETTE.gold, 428);
          } else if (out.netProfit >= 0) {
            SFX.windowGold();
            renderer.fx.triggerFeedback(8, PALETTE.teal, fmtSignedMoney(out.payout), PALETTE.teal, 428);
          } else {
            SFX.fail();
            renderer.fx.triggerFeedback(14, PALETTE.red, `切垮！仅值 ${fmtMoney(out.trueValue)}`, PALETTE.red, 428);
          }
        }
        return;
      }

      if (zone.id === 'act:next') {
        SFX.click();
        renderer.fx.clearFloats();
        const willRage = state.rageFreeNext;
        advanceAfterReveal(state);
        if (willRage && state.phase === 'PICK') {
          SFX.rage();
          renderer.fx.triggerFeedback(10, PALETTE.red, '破防暴走 · 免单大货！', PALETTE.gold, 622);
        }
        return;
      }

      if (zone.id === 'act:settle') {
        renderer.fx.clearFloats();
        const res = settleDayRent(state);
        if (res === 'SURVIVED') {
          SFX.jackpot();
          renderer.fx.triggerFeedback(8, PALETTE.green, `过关！闯进第 ${state.day} 天`, PALETTE.green, 622);
        } else {
          SFX.fail();
        }
        return;
      }

      if (zone.id === 'act:restart') {
        SFX.click();
        renderer.fx.clearFloats();
        const prevDiscovered = state.discovered;
        state = createInitialState();
        state.discovered = prevDiscovered;
        return;
      }

      if (zone.id === 'act:share') {
        SFX.click();
        const boat = getCurrentBoat(state.peakCash);
        const { title } = getEndTitle(state.daysSurvived, state.peakCash);
        const shareTxt = `我在《澡盆打捞王》硬扛了 ${state.daysSurvived} 天收租，最高身价 ${fmtMoney(state.peakCash)}，开上【${boat.name}】，称号「${title}」！你能撑过第几天？`;
        navigator.clipboard?.writeText(shareTxt).catch(() => {});
        // Float near bottom button so it NEVER covers the poster title!
        renderer.fx.triggerFeedback(4, PALETTE.teal, '战报已复制，快发群！', PALETTE.teal, 540);
        return;
      }
    }
  }
}

function handleScrubMove(cx: number, cy: number): void {
  if (state.phase !== 'SCRUB_1' && state.phase !== 'SCRUB_2') return;
  const ratio = renderer.fx.scrubAt(cx, cy - 10);
  if (ratio < 0) return;

  SFX.scrub();
  const target = state.phase === 'SCRUB_1' ? GAME_CONFIG.window1Ratio : GAME_CONFIG.window2Ratio;
  if (ratio >= target) {
    const observedHint = renderer.fx.inspectExposedWindow();
    const evt = updateScrubProgress(state, ratio, observedHint);
    if (evt === 'OPENED_1') {
      if (state.seenHint === 'gold') {
        SFX.windowGold();
        renderer.fx.triggerFeedback(9, PALETTE.gold, '一窗露金光！', PALETTE.gold, 428);
      } else if (state.seenHint === 'tech') {
        SFX.windowGold();
        renderer.fx.triggerFeedback(6, PALETTE.teal, '一窗露青蓝！', PALETTE.teal, 428);
      } else if (state.seenHint === 'flaw') {
        SFX.fail();
        renderer.fx.triggerFeedback(8, PALETTE.red, '糟了！露出破底！', PALETTE.gold, 428);
      } else {
        SFX.windowRust();
        renderer.fx.triggerFeedback(6, '#94A3B8', '灰暗铁壳无亮光', '#FFFDF7', 428);
      }
    } else if (evt === 'OPENED_2') {
      if (state.offerDelta > 0) {
        SFX.jackpot();
        renderer.fx.triggerFeedback(11, PALETTE.gold, `贩子追价 ${fmtSignedMoney(state.offerDelta)}!`, PALETTE.gold, 428);
      } else {
        SFX.fail();
        renderer.fx.triggerFeedback(12, PALETTE.red, `露馅砍价 ${fmtSignedMoney(state.offerDelta)}!`, PALETTE.gold, 428);
      }
    }
  } else {
    updateScrubProgress(state, ratio);
  }
}

canvas.addEventListener('pointerdown', e => {
  isPointerDown = true;
  canvas.setPointerCapture(e.pointerId);
  const pt = toCanvasCoords(e.clientX, e.clientY);
  if (!state.showCodex && (state.phase === 'SCRUB_1' || state.phase === 'SCRUB_2')) {
    handleScrubMove(pt.x, pt.y);
  } else {
    handleTap(pt.x, pt.y);
  }
});

canvas.addEventListener('pointermove', e => {
  if (!isPointerDown || state.showCodex || (state.phase !== 'SCRUB_1' && state.phase !== 'SCRUB_2')) return;
  const pt = toCanvasCoords(e.clientX, e.clientY);
  handleScrubMove(pt.x, pt.y);
});

window.addEventListener('pointerup', () => {
  isPointerDown = false;
  renderer.fx.pointerPos = null;
});

function loop(): void {
  tick++;
  renderer.render(state, tick, isPointerDown);
  requestAnimationFrame(loop);
}

loop();
