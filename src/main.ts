import { SFX } from './audio.ts';
import { GAME_CONFIG, PALETTE, getEndTitle } from './config.ts';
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
      if (zone.id.startsWith('pick:')) {
        const boxId = zone.id.slice(5);
        if (selectBox(state, boxId) && state.currentItem) {
          SFX.click();
          renderer.fx.prepareBox(boxId, state.currentItem, state.itemRotationDeg);
        }
        return;
      }

      if (zone.id === 'act:window2') {
        if (pushToSecondWindow(state)) {
          SFX.click();
          renderer.fx.triggerFeedback(6, PALETTE.gold, '加码冲第 2 窗！', PALETTE.gold);
        }
        return;
      }

      if (zone.id === 'act:sell') {
        const out = resolveOffer(state, true);
        if (out) {
          if (out.dealerOffer >= out.trueValue) {
            SFX.jackpot();
            renderer.fx.triggerFeedback(8, PALETTE.green, `套现 +¥${out.payout.toLocaleString()}`, PALETTE.green);
          } else {
            SFX.fail();
            renderer.fx.triggerFeedback(10, PALETTE.gold, `卖早了！真值¥${out.trueValue.toLocaleString()}`, PALETTE.gold);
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
            renderer.fx.triggerFeedback(16, PALETTE.gold, `暴富 +¥${out.payout.toLocaleString()}!`, PALETTE.gold);
          } else if (out.netProfit >= 0) {
            SFX.windowGold();
            renderer.fx.triggerFeedback(8, PALETTE.teal, `+¥${out.payout.toLocaleString()}`, PALETTE.teal);
          } else {
            SFX.fail();
            renderer.fx.triggerFeedback(14, PALETTE.red, `切垮！仅值¥${out.trueValue}`, PALETTE.red);
          }
        }
        return;
      }

      if (zone.id === 'act:next') {
        SFX.click();
        const willRage = state.rageFreeNext;
        advanceAfterReveal(state);
        if (willRage && state.phase === 'PICK') {
          SFX.rage();
          renderer.fx.triggerFeedback(10, PALETTE.red, '三十年河东河西！', PALETTE.red);
        }
        return;
      }

      if (zone.id === 'act:settle') {
        const res = settleDayRent(state);
        if (res === 'SURVIVED') {
          SFX.jackpot();
          renderer.fx.triggerFeedback(8, PALETTE.green, `过关！闯进第 ${state.day} 天`, PALETTE.green);
        } else {
          SFX.fail();
          renderer.fx.triggerFeedback(12, PALETTE.red, '交不起租被踹回澡盆！', PALETTE.red);
        }
        return;
      }

      if (zone.id === 'act:restart') {
        SFX.click();
        const prevDiscovered = state.discovered;
        state = createInitialState();
        state.discovered = prevDiscovered;
        return;
      }

      if (zone.id === 'act:share') {
        SFX.click();
        const boat = getCurrentBoat(state.peakCash);
        const { title } = getEndTitle(state.daysSurvived, state.peakCash);
        const shareTxt = `我在《澡盆打捞王》硬扛了 ${state.daysSurvived} 天海面收租，最高身价 ¥${state.peakCash.toLocaleString()}，开上【${boat.name}】，称号「${title}」！你能撑过第几天？`;
        navigator.clipboard?.writeText(shareTxt).catch(() => {});
        renderer.fx.triggerFeedback(4, PALETTE.teal, '战报已复制！', PALETTE.teal);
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
        renderer.fx.triggerFeedback(9, PALETTE.gold, '一窗露金光！！', PALETTE.gold);
      } else if (state.seenHint === 'tech') {
        SFX.windowGold();
        renderer.fx.triggerFeedback(6, PALETTE.teal, '一窗露青光！', PALETTE.teal);
      } else if (state.seenHint === 'flaw') {
        SFX.fail();
        renderer.fx.triggerFeedback(8, PALETTE.red, '糟了！露出破底！', PALETTE.red);
      } else {
        SFX.windowRust();
        renderer.fx.triggerFeedback(6, '#94A3B8', '这角全是铁锈…', '#CBD5E1');
      }
    } else if (evt === 'OPENED_2') {
      if (state.offerDelta > 0) {
        SFX.jackpot();
        renderer.fx.triggerFeedback(11, PALETTE.gold, `贩子追价 +¥${state.offerDelta.toLocaleString()}!`, PALETTE.gold);
      } else {
        SFX.fail();
        renderer.fx.triggerFeedback(12, PALETTE.red, `露馅砍价 -¥${Math.abs(state.offerDelta).toLocaleString()}!`, PALETTE.red);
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
  if (state.phase === 'SCRUB_1' || state.phase === 'SCRUB_2') {
    handleScrubMove(pt.x, pt.y);
  } else {
    handleTap(pt.x, pt.y);
  }
});

canvas.addEventListener('pointermove', e => {
  if (!isPointerDown || (state.phase !== 'SCRUB_1' && state.phase !== 'SCRUB_2')) return;
  const pt = toCanvasCoords(e.clientX, e.clientY);
  handleScrubMove(pt.x, pt.y);
});

window.addEventListener('pointerup', () => {
  isPointerDown = false;
});

function loop(): void {
  tick++;
  renderer.render(state, tick);
  requestAnimationFrame(loop);
}

loop();
