import { PALETTE } from './config.ts';
import type { ItemDef, WindowHint } from './config.ts';
import { drawItemToCanvas } from './items_art.ts';

interface Particle { x: number; y: number; vx: number; vy: number; r: number; color: string; life: number; }
interface FloatText { x: number; y: number; text: string; color: string; life: number; }

export class MudAndEffects {
  public mudCanvas: HTMLCanvasElement;
  private mudCtx: CanvasRenderingContext2D;
  public itemCanvas: HTMLCanvasElement;
  private itemCtx: CanvasRenderingContext2D;
  private initialMudPixels = 1;

  public pointerPos: { x: number; y: number } | null = null;
  private particles: Particle[] = [];
  private floats: FloatText[] = [];
  public shakeTime = 0;
  public shakeMag = 0;
  public readonly boxCenter = { x: 202, y: 296, r: 112 };

  constructor() {
    this.mudCanvas = document.createElement('canvas');
    this.mudCanvas.width = 260;
    this.mudCanvas.height = 260;
    const mCtx = this.mudCanvas.getContext('2d');
    if (!mCtx) throw new Error('Offscreen mud 2D unavailable');
    this.mudCtx = mCtx;

    this.itemCanvas = document.createElement('canvas');
    this.itemCanvas.width = 260;
    this.itemCanvas.height = 260;
    const iCtx = this.itemCanvas.getContext('2d');
    if (!iCtx) throw new Error('Offscreen item 2D unavailable');
    this.itemCtx = iCtx;
  }

  public clearFloats(): void {
    this.floats = [];
  }

  public prepareBox(visualKind: 0 | 1 | 2, item: ItemDef, rotationDeg: number): void {
    this.pointerPos = null;
    drawItemToCanvas(this.itemCtx, item, rotationDeg);

    const c = this.mudCtx;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, 260, 260);
    c.save();
    c.translate(130, 130);
    c.strokeStyle = PALETTE.ink;
    c.lineWidth = 5;
    c.lineJoin = 'round';

    // Distinct silhouettes per box tier, ALL generously >= r=112px so zero item corner ever pokes out!
    if (visualKind === 0) {
      // Tier 0: Organic round sea-mud lump with kelp
      c.fillStyle = PALETTE.mud;
      c.beginPath();
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r = 112 + Math.sin(i * 3) * 6 + Math.cos(i * 5) * 4;
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = PALETTE.mudDark;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.25;
        c.beginPath(); c.arc(Math.cos(a) * 58, Math.sin(a) * 54, 14, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = '#6B9E78'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(-55, -26); c.quadraticCurveTo(0, -68, 52, -18); c.stroke();
    } else if (visualKind === 1) {
      // Tier 1: Riveted rusty shipwreck iron crate
      c.fillStyle = '#6B4433';
      c.beginPath();
      c.roundRect(-108, -104, 216, 208, 20);
      c.fill(); c.stroke();
      c.fillStyle = '#4A2E22';
      c.fillRect(-104, -18, 208, 36);
      c.strokeRect(-104, -18, 208, 36);
      c.fillStyle = '#8F5D46';
      for (const [rx, ry] of [[-86, -82], [86, -82], [-86, 82], [86, 82]]) {
        c.beginPath(); c.arc(rx, ry, 9, 0, Math.PI * 2); c.fill(); c.stroke();
      }
    } else {
      // Tier 2: Ornate barnacle-encrusted deep-sea treasure chest
      c.fillStyle = '#4A2F5E';
      c.beginPath();
      c.roundRect(-114, -108, 228, 216, 28);
      c.fill(); c.stroke();
      c.fillStyle = '#734B91';
      c.fillRect(-110, -24, 220, 26);
      c.strokeRect(-110, -24, 220, 26);
      // Gold lock plate & decorative sea shells
      c.fillStyle = '#A67C37';
      c.fillRect(-20, -30, 40, 46); c.strokeRect(-20, -30, 40, 46);
      c.fillStyle = '#87A89E';
      c.beginPath(); c.arc(-74, 56, 20, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.arc(74, -64, 18, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();

    // Accurately count initial opaque mud pixels so scrub progress starts strictly at 0%!
    this.initialMudPixels = this.countOpaqueMudPixels();
  }

  private countOpaqueMudPixels(): number {
    const data = this.mudCtx.getImageData(0, 0, 260, 260).data;
    let opaque = 0;
    for (let i = 3; i < data.length; i += 32) {
      if (data[i] >= 40) opaque++;
    }
    return Math.max(1, opaque);
  }

  public scrubAt(canvasX: number, canvasY: number): number {
    const localX = canvasX - (this.boxCenter.x - 130);
    const localY = canvasY - (this.boxCenter.y - 130);
    if (localX < 8 || localX > 252 || localY < 8 || localY > 252) return -1;

    this.pointerPos = { x: canvasX, y: canvasY };
    this.mudCtx.save();
    this.mudCtx.globalCompositeOperation = 'destination-out';
    this.mudCtx.beginPath();
    this.mudCtx.arc(localX, localY, 21, 0, Math.PI * 2);
    this.mudCtx.fill();
    this.mudCtx.restore();

    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: canvasX, y: canvasY,
        vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.8) * 6,
        r: 2.5 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#E6FFFB' : PALETTE.teal,
        life: 1
      });
    }

    const remaining = this.countOpaqueMudPixels();
    return Math.max(0, Math.min(1, (this.initialMudPixels - remaining) / this.initialMudPixels));
  }

  // Samples ACTUAL exposed item pixels (including gold, cream watch dial, teal/blue porcelain, and red/dark flaws!)
  public inspectExposedWindow(): WindowHint {
    const mudData = this.mudCtx.getImageData(10, 10, 240, 240).data;
    const itemData = this.itemCtx.getImageData(10, 10, 240, 240).data;

    let visible = 0;
    let goldPx = 0;
    let techPx = 0;
    let flawPx = 0;

    for (let i = 0; i < mudData.length; i += 16) {
      if (mudData[i + 3] < 50 && itemData[i + 3] > 120) {
        const r = itemData[i], g = itemData[i + 1], b = itemData[i + 2];
        // Ignore pure outline black (#111820) so strokes don't count as flaws!
        if (r < 28 && g < 34 && b < 42) continue;
        visible++;

        // Gold, bright gold highlight, or antique ivory watch dial (#FFC53D / #FFF7CC / #FFFDF0)
        if ((r > 215 && g > 170 && b < 150) || (r > 240 && g > 235 && b > 215)) {
          goldPx++;
        } else if ((b > 170 && g > 165 && r < 120) || (b > 175 && r < 70 && g < 130)) {
          // Teal core or Ming porcelain blue
          techPx++;
        } else if (
          (r > 215 && g < 110 && b < 110) || // Broken red plastic / cheap terracotta
          (r > 65 && r < 120 && g > 40 && g < 75 && b < 55) || // Chocolate / snapped brown wire
          (r >= 26 && r < 52 && g >= 34 && g < 55 && b >= 40 && b < 62) // Dead black fan hole / broken cup base (#1E262C)
        ) {
          flawPx++;
        }
      }
    }

    if (visible < 8) return 'rust';
    if (flawPx / visible >= 0.16) return 'flaw';
    if (goldPx / visible >= 0.14) return 'gold';
    if (techPx / visible >= 0.14) return 'tech';
    return 'rust';
  }

  public triggerFeedback(shakeMag: number, burstColor: string, floatMsg?: string, floatColor?: string, floatY = 148): void {
    this.shakeMag = shakeMag;
    this.shakeTime = 14;
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 7.5;
      this.particles.push({
        x: this.boxCenter.x, y: this.boxCenter.y,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.5,
        r: 4 + Math.random() * 5,
        color: i % 3 === 0 ? PALETTE.paper : burstColor,
        life: 1
      });
    }
    if (floatMsg) {
      this.floats = [{ x: this.boxCenter.x, y: floatY, text: floatMsg, color: floatColor || PALETTE.gold, life: 1 }];
    }
  }

  public drawEffects(c: CanvasRenderingContext2D, isScrubbing: boolean): void {
    if (isScrubbing && this.pointerPos) {
      // Live pressurized water jet nozzle ring
      c.save();
      c.strokeStyle = '#E6FFFB';
      c.lineWidth = 3;
      c.beginPath(); c.arc(this.pointerPos.x, this.pointerPos.y, 18, 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(54, 207, 201, 0.28)';
      c.fill();
      c.restore();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.26; p.life -= 0.04;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      c.globalAlpha = p.life; c.fillStyle = p.color;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
    }

    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y -= 0.9; f.life -= 0.024;
      if (f.life <= 0) { this.floats.splice(i, 1); continue; }
      c.globalAlpha = Math.min(1, f.life * 1.5);
      c.font = '900 20px sans-serif'; c.textAlign = 'center';
      c.strokeStyle = PALETTE.ink; c.lineWidth = 6;
      c.strokeText(f.text, f.x, f.y, 360);
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y, 360);
    }
    c.globalAlpha = 1;
  }
}
