import { PALETTE } from './config.ts';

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
  private particles: Particle[] = [];
  private floats: FloatText[] = [];
  public shakeTime = 0;
  public shakeMag = 0;
  public readonly boxCenter = { x: 202, y: 300, r: 108 };

  constructor() {
    this.mudCanvas = document.createElement('canvas');
    this.mudCanvas.width = 260;
    this.mudCanvas.height = 260;
    const mCtx = this.mudCanvas.getContext('2d');
    if (!mCtx) throw new Error('Offscreen 2D unavailable');
    this.mudCtx = mCtx;
  }

  public resetMudShell(costTierId: string): void {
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
    const lobes = 11;
    for (let i = 0; i <= lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2;
      const rad = 98 + Math.sin(i * 2.7) * 11 + Math.cos(i * 4.1) * 7;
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
      c.arc(Math.cos(a) * 52, Math.sin(a) * 48, 13 + (i % 3) * 4, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = '#6B9E78';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-45, -20);
    c.quadraticCurveTo(-15, -55, 25, -25);
    c.moveTo(-30, 35);
    c.quadraticCurveTo(10, 65, 50, 20);
    c.stroke();
    c.restore();
  }

  public scrubAt(canvasX: number, canvasY: number): number {
    const localX = canvasX - (this.boxCenter.x - 130);
    const localY = canvasY - (this.boxCenter.y - 130);
    if (localX < 0 || localX > 260 || localY < 0 || localY > 260) return -1;

    this.mudCtx.save();
    this.mudCtx.globalCompositeOperation = 'destination-out';
    this.mudCtx.beginPath();
    this.mudCtx.arc(localX, localY, 26, 0, Math.PI * 2);
    this.mudCtx.fill();
    this.mudCtx.restore();

    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: canvasX,
        y: canvasY,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.7) * 6,
        r: 3 + Math.random() * 4,
        color: i % 2 === 0 ? PALETTE.teal : '#6B8E78',
        life: 1
      });
    }

    const img = this.mudCtx.getImageData(35, 35, 190, 190).data;
    let total = 0;
    let cleared = 0;
    for (let i = 3; i < img.length; i += 32) {
      total++;
      if (img[i] < 40) cleared++;
    }
    return total > 0 ? cleared / total : 0;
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
        y: this.boxCenter.y - 70,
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
