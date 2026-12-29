import { PALETTE } from './config.ts';
import type { ItemDef, WindowHint } from './config.ts';
import { drawItemToCanvas } from './items_art.ts';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export class MudAndEffects {
  public mudCanvas: HTMLCanvasElement;
  private mudCtx: CanvasRenderingContext2D;
  public itemCanvas: HTMLCanvasElement;
  private itemCtx: CanvasRenderingContext2D;
  public scrubSpots: Array<{ x: number; y: number }> = [];

  private particles: Particle[] = [];
  private floats: FloatText[] = [];
  public shakeTime = 0;
  public shakeMag = 0;
  public readonly boxCenter = { x: 202, y: 298, r: 108 };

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

  public prepareBox(costTierId: string, item: ItemDef, rotationDeg: number): void {
    this.scrubSpots = [];
    // 1. Render the ACTUAL true item underneath with random 90-deg rotation so players can't memorize fixed coordinates!
    drawItemToCanvas(this.itemCtx, item, rotationDeg);

    // 2. Cover with thick irregular sea-mud shell
    const c = this.mudCtx;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, 260, 260);

    const shellColor = costTierId === 'box_big' ? '#4A355C' : costTierId === 'box_mid' ? '#5C4033' : PALETTE.mud;
    const darkColor = costTierId === 'box_big' ? '#2D1E3B' : costTierId === 'box_mid' ? '#3B261D' : PALETTE.mudDark;

    c.save();
    c.translate(130, 130);
    c.fillStyle = shellColor;
    c.strokeStyle = PALETTE.ink;
    c.lineWidth = 5;
    c.beginPath();
    const lobes = 12;
    for (let i = 0; i <= lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2;
      const rad = 104 + Math.sin(i * 2.7) * 10 + Math.cos(i * 4.1) * 7;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = darkColor;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      c.beginPath();
      c.arc(Math.cos(a) * 54, Math.sin(a) * 50, 12 + (i % 3) * 4, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = '#6B9E78';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-48, -22);
    c.quadraticCurveTo(-15, -58, 28, -26);
    c.moveTo(-32, 36);
    c.quadraticCurveTo(12, 66, 52, 22);
    c.stroke();
    c.restore();
  }

  public scrubAt(canvasX: number, canvasY: number): number {
    const localX = canvasX - (this.boxCenter.x - 130);
    const localY = canvasY - (this.boxCenter.y - 130);
    if (localX < 18 || localX > 242 || localY < 18 || localY > 242) return -1;

    this.mudCtx.save();
    this.mudCtx.globalCompositeOperation = 'destination-out';
    this.mudCtx.beginPath();
    this.mudCtx.arc(localX, localY, 19, 0, Math.PI * 2);
    this.mudCtx.fill();
    this.mudCtx.restore();

    if (
      this.scrubSpots.length === 0 ||
      Math.hypot(
        localX - this.scrubSpots[this.scrubSpots.length - 1].x,
        localY - this.scrubSpots[this.scrubSpots.length - 1].y
      ) > 10
    ) {
      this.scrubSpots.push({ x: localX, y: localY });
    }

    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: canvasX,
        y: canvasY,
        vx: (Math.random() - 0.5) * 5.5,
        vy: (Math.random() - 0.7) * 5.5,
        r: 2.8 + Math.random() * 3.5,
        color: i % 2 === 0 ? PALETTE.teal : '#6B8E78',
        life: 1
      });
    }

    // Measure cleared window ratio inside item zone (40..220)
    const img = this.mudCtx.getImageData(40, 40, 180, 180).data;
    let total = 0;
    let cleared = 0;
    for (let i = 3; i < img.length; i += 32) {
      total++;
      if (img[i] < 40) cleared++;
    }
    return total > 0 ? cleared / total : 0;
  }

  // Inspects the ACTUAL pixels of the true item visible through the player's scrubbed window!
  public inspectExposedWindow(): WindowHint {
    const mudData = this.mudCtx.getImageData(30, 30, 200, 200).data;
    const itemData = this.itemCtx.getImageData(30, 30, 200, 200).data;

    let visibleItemPixels = 0;
    let goldPixels = 0;
    let tealPixels = 0;
    let flawPixels = 0;

    for (let i = 0; i < mudData.length; i += 16) {
      const mudAlpha = mudData[i + 3];
      const itemAlpha = itemData[i + 3];
      if (mudAlpha < 50 && itemAlpha > 120) {
        visibleItemPixels++;
        const r = itemData[i];
        const g = itemData[i + 1];
        const b = itemData[i + 2];
        // Bright gold (#FFC53D / #FFF7CC)
        if (r > 215 && g > 170 && b < 140) {
          goldPixels++;
        } else if (b > 175 && g > 175 && r < 120) {
          // Glowing teal core (#36CFC9)
          tealPixels++;
        } else if ((r > 210 && g < 110 && b < 110) || (r < 50 && g < 55 && b < 60 && !(r < 25 && g < 30 && b < 38))) {
          // Red broken plastic tub (#FF4D4F) or dead dark fan hole / torn speaker cone (#1E262C / #473C35)
          flawPixels++;
        }
      }
    }

    if (visibleItemPixels < 8) return 'rust';
    const flawRatio = flawPixels / visibleItemPixels;
    const goldRatio = goldPixels / visibleItemPixels;
    const tealRatio = tealPixels / visibleItemPixels;

    // If red plastic / broken dark hole is exposed in the window, dealer immediately spots the flaw!
    if (flawRatio >= 0.16) return 'flaw';
    if (goldRatio >= 0.16) return 'gold';
    if (tealRatio >= 0.16) return 'tech';
    return 'rust';
  }

  public drawWindowFootprint(c: CanvasRenderingContext2D): void {
    if (this.scrubSpots.length === 0) return;
    const ox = this.boxCenter.x - 130;
    const oy = this.boxCenter.y - 130;
    c.save();
    c.strokeStyle = 'rgba(255, 253, 247, 0.55)';
    c.lineWidth = 2;
    c.setLineDash([4, 4]);
    let minX = 260, minY = 260, maxX = 0, maxY = 0;
    for (const pt of this.scrubSpots) {
      if (pt.x - 18 < minX) minX = pt.x - 18;
      if (pt.y - 18 < minY) minY = pt.y - 18;
      if (pt.x + 18 > maxX) maxX = pt.x + 18;
      if (pt.y + 18 > maxY) maxY = pt.y + 18;
    }
    c.strokeRect(ox + minX, oy + minY, maxX - minX, maxY - minY);
    c.font = 'bold 11px sans-serif';
    c.fillStyle = 'rgba(255, 253, 247, 0.78)';
    c.textAlign = 'center';
    c.fillText('↑ 刚才开窗处', ox + (minX + maxX) / 2, oy + maxY + 14);
    c.restore();
  }

  public triggerFeedback(shakeMag: number, burstColor: string, floatMsg?: string, floatColor?: string): void {
    this.shakeMag = shakeMag;
    this.shakeTime = 14;
    for (let i = 0; i < 22; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 7;
      this.particles.push({
        x: this.boxCenter.x,
        y: this.boxCenter.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        r: 4 + Math.random() * 5,
        color: i % 3 === 0 ? PALETTE.paper : burstColor,
        life: 1
      });
    }
    if (floatMsg) {
      this.floats.push({
        x: this.boxCenter.x,
        y: this.boxCenter.y - 72,
        text: floatMsg,
        color: floatColor || PALETTE.gold,
        life: 1
      });
    }
  }

  public drawEffects(c: CanvasRenderingContext2D): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.life -= 0.04;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      c.globalAlpha = p.life;
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fill();
    }

    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y -= 1.3;
      f.life -= 0.022;
      if (f.life <= 0) {
        this.floats.splice(i, 1);
        continue;
      }
      c.globalAlpha = Math.min(1, f.life * 1.4);
      c.font = '900 23px sans-serif';
      c.textAlign = 'center';
      c.strokeStyle = PALETTE.ink;
      c.lineWidth = 5;
      c.strokeText(f.text, f.x, f.y);
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y);
    }
    c.globalAlpha = 1;
  }
}
