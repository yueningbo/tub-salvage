import { PALETTE } from './config.ts';
import type { ItemDef } from './config.ts';

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// Helper to draw upright text even when the underlying item is rotated
function uprightLabel(c: CanvasRenderingContext2D, text: string, x: number, y: number, rotRad: number, color: string, size = 14): void {
  c.save();
  c.translate(x, y);
  c.rotate(-rotRad);
  c.fillStyle = color;
  c.font = `900 ${size}px sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, 0);
  c.restore();
}

// All items strictly scaled inside r <= 76px so NO rotation ever pokes outside the r=112px mud shell!
export function drawItemToCanvas(c: CanvasRenderingContext2D, item: ItemDef, rotationDeg = 0): void {
  c.clearRect(0, 0, 260, 260);
  const rotRad = (rotationDeg * Math.PI) / 180;
  c.save();
  c.translate(130, 130);
  c.scale(0.76, 0.76);
  if (rotRad) c.rotate(rotRad);
  c.strokeStyle = PALETTE.ink;
  c.lineWidth = 5;
  c.lineJoin = 'round';

  switch (item.shape) {
    case 'filter': {
      c.fillStyle = '#5A6670';
      rr(c, -72, -80, 144, 160, 18); c.fill(); c.stroke();
      c.fillStyle = '#39424A';
      for (const [rx, ry] of [[-54, -62], [54, -62], [-54, 62], [54, 62]]) {
        c.beginPath(); c.arc(rx, ry, 7, 0, Math.PI * 2); c.fill(); c.stroke();
      }
      c.fillStyle = PALETTE.teal;
      rr(c, -44, -52, 88, 108, 14); c.fill(); c.stroke();
      c.fillStyle = '#E6FFFB'; c.fillRect(-30, -38, 14, 80);
      c.fillStyle = PALETTE.gold;
      c.beginPath(); c.arc(0, -14, 24, 0, Math.PI * 2); c.fill(); c.stroke();
      uprightLabel(c, 'SSR', 0, 34, rotRad, PALETTE.ink, 17);
      break;
    }

    case 'ac': {
      // Distinctive louver slats + broken dark fan hole
      c.fillStyle = '#5A6670';
      rr(c, -76, -68, 152, 136, 12); c.fill(); c.stroke();
      // Right-side louver slats (instant silhouette differentiator!)
      c.fillStyle = '#39424A';
      for (let ly = -44; ly <= 36; ly += 16) {
        c.fillRect(28, ly, 36, 7);
      }
      c.fillStyle = '#1E262C';
      c.beginPath(); c.arc(-20, 0, 44, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = '#8B5E3C'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(-48, -24); c.lineTo(10, 24); c.moveTo(8, -28); c.lineTo(-42, 28); c.stroke();
      break;
    }

    case 'toilet': {
      c.fillStyle = PALETTE.gold;
      rr(c, -64, -76, 44, 80, 10); c.fill(); c.stroke();
      rr(c, -64, -4, 130, 50, 22); c.fill(); c.stroke();
      rr(c, -34, 42, 74, 36, 10); c.fill(); c.stroke();
      c.fillStyle = '#FFF7CC';
      c.fillRect(-52, -62, 12, 50); c.fillRect(-36, 8, 70, 12);
      break;
    }

    case 'tub': {
      c.save();
      c.beginPath();
      c.moveTo(-80, -40); c.lineTo(80, -40); c.lineTo(58, 56); c.lineTo(-58, 56);
      c.closePath();
      c.fillStyle = PALETTE.red; c.fill(); c.clip();
      c.fillStyle = PALETTE.gold;
      c.beginPath();
      c.moveTo(-86, -48); c.lineTo(86, -48); c.lineTo(86, 2);
      c.quadraticCurveTo(50, 22, 30, -4); c.quadraticCurveTo(0, -22, -24, 12);
      c.quadraticCurveTo(-56, 26, -86, -6); c.closePath(); c.fill();
      c.fillStyle = '#FFF7CC'; c.fillRect(-58, -32, 92, 12);
      c.restore();
      c.beginPath(); c.moveTo(-80, -40); c.lineTo(80, -40); c.lineTo(58, 56); c.lineTo(-58, 56); c.closePath(); c.stroke();
      c.fillStyle = PALETTE.gold; rr(c, -86, -50, 172, 18, 9); c.fill(); c.stroke();
      c.fillStyle = '#1E262C';
      c.beginPath(); c.moveTo(-8, 12); c.lineTo(14, 30); c.lineTo(2, 54); c.lineTo(-18, 36); c.closePath(); c.fill();
      break;
    }

    case 'goldbar': {
      c.fillStyle = PALETTE.gold;
      c.beginPath(); c.moveTo(-58, -46); c.lineTo(58, -46); c.lineTo(78, 46); c.lineTo(-78, 46); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#FFE58F';
      c.beginPath(); c.moveTo(-44, -34); c.lineTo(44, -34); c.lineTo(56, 28); c.lineTo(-56, 28); c.closePath(); c.fill(); c.stroke();
      uprightLabel(c, 'AU999', 0, -2, rotRad, '#8C5E00', 18);
      break;
    }

    case 'choco': {
      // Half gold foil wrapper, half bitten brown melted chocolate!
      c.fillStyle = '#5C3A21';
      rr(c, -74, -46, 148, 92, 10); c.fill(); c.stroke();
      c.fillStyle = '#3E2514';
      for (let gx = -56; gx <= 36; gx += 32) {
        c.fillRect(gx, -30, 24, 24); c.fillRect(gx, 4, 24, 24);
      }
      c.fillStyle = PALETTE.gold;
      c.beginPath(); c.moveTo(-74, -46); c.lineTo(10, -46); c.lineTo(-12, 0); c.lineTo(14, 46); c.lineTo(-74, 46); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#FFF7CC'; c.fillRect(-58, -32, 14, 64);
      break;
    }

    case 'watch': {
      c.fillStyle = PALETTE.gold;
      c.beginPath(); c.arc(0, -72, 16, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(0, 6, 68, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#FFFDF0';
      c.beginPath(); c.arc(0, 6, 48, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = PALETTE.ink; c.lineWidth = 5;
      c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -26); c.moveTo(0, 6); c.lineTo(24, 16); c.stroke();
      c.fillStyle = PALETTE.gold; c.beginPath(); c.arc(0, 6, 8, 0, Math.PI * 2); c.fill(); c.stroke();
      break;
    }

    case 'trophy': {
      c.fillStyle = PALETTE.gold;
      c.beginPath(); c.moveTo(-56, -66); c.lineTo(56, -66); c.lineTo(34, 6); c.lineTo(-34, 6); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#FFF7CC'; c.fillRect(-36, -54, 15, 44);
      c.fillStyle = '#1E262C';
      c.beginPath(); c.moveTo(-44, 16); c.lineTo(42, 16); c.lineTo(54, 66); c.lineTo(-10, 56); c.lineTo(-50, 68); c.closePath(); c.fill(); c.stroke();
      uprightLabel(c, '9.9包邮', 0, 42, rotRad, PALETTE.red, 14);
      break;
    }

    case 'key': {
      c.fillStyle = PALETTE.teal;
      rr(c, -76, -52, 152, 112, 16); c.fill(); c.stroke();
      c.fillStyle = PALETTE.gold;
      rr(c, -30, -74, 60, 24, 8); c.fill(); c.stroke();
      c.beginPath(); c.arc(0, 4, 34, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#FFF7CC'; c.fillRect(-60, -36, 120, 10);
      uprightLabel(c, '游艇', 0, 5, rotRad, PALETTE.ink, 16);
      break;
    }

    case 'speaker': {
      c.fillStyle = '#2B343B';
      rr(c, -62, -76, 124, 152, 16); c.fill(); c.stroke();
      c.fillStyle = PALETTE.teal;
      c.beginPath(); c.arc(0, 8, 50, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#1E262C';
      c.beginPath(); c.arc(0, 8, 34, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = PALETTE.red; c.lineWidth = 5;
      c.beginPath(); c.moveTo(-20, -6); c.lineTo(18, 22); c.stroke();
      break;
    }

    case 'vase': {
      // Blue-and-white Ming porcelain vase
      c.fillStyle = '#F8FAFC';
      c.beginPath();
      c.moveTo(-24, -76); c.lineTo(24, -76); c.lineTo(18, -44);
      c.quadraticCurveTo(64, -10, 44, 62); c.lineTo(30, 76); c.lineTo(-30, 76); c.lineTo(-44, 62);
      c.quadraticCurveTo(-64, -10, -18, -44); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = PALETTE.teal;
      c.fillRect(-38, -6, 76, 22);
      c.fillStyle = '#1D4ED8';
      c.beginPath(); c.arc(0, 6, 18, 0, Math.PI * 2); c.fill();
      c.fillRect(-24, -68, 48, 10);
      break;
    }

    case 'pot': {
      // Cheap cracked flowerpot with blue stripe on top, red terracotta + crack on bottom
      c.fillStyle = '#F8FAFC';
      rr(c, -64, -58, 128, 30, 6); c.fill(); c.stroke();
      c.fillStyle = PALETTE.teal; c.fillRect(-56, -48, 112, 12);
      c.fillStyle = PALETTE.red;
      c.beginPath(); c.moveTo(-54, -28); c.lineTo(54, -28); c.lineTo(38, 64); c.lineTo(-38, 64); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#1E262C';
      c.beginPath(); c.moveTo(4, -16); c.lineTo(24, 18); c.lineTo(6, 60); c.lineTo(-6, 26); c.closePath(); c.fill();
      uprightLabel(c, '10元', -20, 26, rotRad, '#FFFDF7', 16);
      break;
    }

    case 'core': {
      // Twin transparent filtration cylinders + gold valve bar
      c.fillStyle = PALETTE.teal;
      rr(c, -56, -46, 48, 116, 18); c.fill(); c.stroke();
      rr(c, 8, -46, 48, 116, 18); c.fill(); c.stroke();
      c.fillStyle = '#E6FFFB';
      c.fillRect(-44, -30, 12, 82); c.fillRect(20, -30, 12, 82);
      c.fillStyle = PALETTE.gold;
      rr(c, -48, -74, 96, 28, 8); c.fill(); c.stroke();
      break;
    }

    case 'engine': {
      // Distinct 3-blade boat propeller + motor body
      c.fillStyle = '#64748B';
      rr(c, -56, -68, 112, 74, 16); c.fill(); c.stroke();
      c.fillStyle = PALETTE.teal;
      rr(c, -36, -50, 72, 24, 8); c.fill(); c.stroke();
      // Shaft & 3-blade propeller at bottom
      c.fillStyle = '#475569';
      rr(c, -12, 6, 24, 42, 4); c.fill(); c.stroke();
      c.fillStyle = '#CBD5E1';
      c.beginPath(); c.ellipse(-34, 52, 26, 12, -0.3, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(34, 52, 26, 12, 0.3, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(0, 50, 11, 0, Math.PI * 2); c.fill(); c.stroke();
      break;
    }
  }
  c.restore();
}
