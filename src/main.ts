import { SFX } from './audio.ts';
import { GAME_CONFIG, PALETTE, getEndTitle } from './config.ts';
import {
  advanceNextRound,
  createInitialState,
  getCurrentBoat,
  resolveOffer,
  selectBox,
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
          renderer.fx.prepareBox(boxId, state.currentItem);
        }
        return;
      }

      if (zone.id === 'act:sell') {
        const out = resolveOffer(state, true);
        if (out) {
          if (out.dealerOffer >= out.trueValue) {
            SFX.jackpot();
            renderer.fx.triggerFeedback(8, PALETTE.green, `+¥${out.payout.toLocaleString()}`, PALETTE.green);
          } else {
            SFX.fail();
            renderer.fx.triggerFeedback(10, PALETTE.gold, `卖亏了！真值¥${out.trueValue.toLocaleString()}`, PALETTE.gold);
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
        advanceNextRound(state);
        if (willRage && state.phase === 'PICK') {
          SFX.rage();
          renderer.fx.triggerFeedback(10, PALETTE.red, '三十年河东河西！', PALETTE.red);
        }
        return;
      }

      if (zone.id === 'act:restart') {
        SFX.click();
        const prevDiscovered = state.discovered;
        state = createInitialState();
        // Persist collection across quick restarts for meta retention!
        state.discovered = prevDiscovered;
        return;
      }

      if (zone.id === 'act:share') {
        SFX.click();
        const boat = getCurrentBoat(state.cash);
        const { title } = getEndTitle(state.cash, state.discovered.size);
        const shareTxt = `我在《澡盆打捞王》7轮打捞斩获 ¥${state.cash.toLocaleString()}，座驾升到【${boat.name}】，喜提称号「${title}」！你敢来赌一锤海水过滤器吗？`;
        navigator.clipboard?.writeText(shareTxt).catch(() => {});
        renderer.fx.triggerFeedback(4, PALETTE.teal, '战报已复制！', PALETTE.teal);
        return;
      }
    }
  }
}

function handleScrubMove(cx: number, cy: number): void {
  if (state.phase !== 'SCRUB') return;
  const ratio = renderer.fx.scrubAt(cx, cy - 10);
  if (ratio >= 0) {
    SFX.scrub();
    if (ratio >= GAME_CONFIG.windowRevealRatio) {
      const observedHint = renderer.fx.inspectExposedWindow();
      const opened = updateScrubProgress(state, ratio, observedHint);
      if (opened) {
        if (state.seenHint === 'gold') {
          SFX.windowGold();
          renderer.fx.triggerFeedback(9, PALETTE.gold, '窗口真露金光了！', PALETTE.gold);
        } else if (state.seenHint === 'tech') {
          SFX.windowGold();
          renderer.fx.triggerFeedback(6, PALETTE.teal, '露出青色精密件！', PALETTE.teal);
        } else {
          SFX.windowRust();
          renderer.fx.triggerFeedback(6, '#94A3B8', '这角没见金光…', '#CBD5E1');
        }
      }
    } else {
      updateScrubProgress(state, ratio);
    }
  }
}

canvas.addEventListener('pointerdown', e => {
  isPointerDown = true;
  canvas.setPointerCapture(e.pointerId);
  const pt = toCanvasCoords(e.clientX, e.clientY);
  if (state.phase === 'SCRUB') {
    handleScrubMove(pt.x, pt.y);
  } else {
    handleTap(pt.x, pt.y);
  }
});

canvas.addEventListener('pointermove', e => {
  if (!isPointerDown || state.phase !== 'SCRUB') return;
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
