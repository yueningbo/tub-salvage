import { PALETTE } from './config.ts';
import type { ItemDef } from './config.ts';

function roundRectPath(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// Draws the TRUE item onto a 260x260 canvas centered at (130, 130).
// Every item is designed with deliberate local visual ambiguity so partial windows can mislead!
export function drawItemToCanvas(c: CanvasRenderingContext2D, item: ItemDef, rotationDeg = 0): void {
  c.clearRect(0, 0, 260, 260);
  c.save();
  c.translate(130, 130);
  if (rotationDeg) {
    c.rotate((rotationDeg * Math.PI) / 180);
  }
  c.strokeStyle = PALETTE.ink;
  c.lineWidth = 4.5;
  c.lineJoin = 'round';

  switch (item.shape) {
    case 'filter': {
      // SSR Sea-Water Filter: Rusty outer protective cage (looks like junk AC at edges!), glowing teal core + gold gauge inside!
      c.fillStyle = '#5A6670';
      roundRectPath(c, -76, -84, 152, 168, 18);
      c.fill(); c.stroke();
      // Corner rivets
      c.fillStyle = '#39424A';
      for (const [rx, ry] of [[-58, -66], [58, -66], [-58, 66], [58, 66]]) {
        c.beginPath(); c.arc(rx, ry, 7, 0, Math.PI * 2); c.fill(); c.stroke();
      }
      // Inner glowing teal filter chamber
      c.fillStyle = PALETTE.teal;
      roundRectPath(c, -46, -54, 92, 112, 14);
      c.fill(); c.stroke();
      c.fillStyle = '#E6FFFB';
      c.fillRect(-32, -40, 16, 84);
      // Top gold pressure gauge
      c.fillStyle = PALETTE.gold;
      c.beginPath(); c.arc(0, -14, 24, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = PALETTE.ink;
      c.font = '900 13px sans-serif'; c.textAlign = 'center';
      c.fillText('SSR', 0, 42);
      break;
    }

    case 'ac': {
      // Broken AC Unit: IDENTICAL rusty outer cage & rivets at the edges, but broken dark fan & snapped wires inside!
      c.fillStyle = '#5A6670';
      roundRectPath(c, -78, -76, 156, 152, 14);
      c.fill(); c.stroke();
      c.fillStyle = '#39424A';
      for (const [rx, ry] of [[-60, -58], [60, -58], [-60, 58], [60, 58]]) {
        c.beginPath(); c.arc(rx, ry, 7, 0, Math.PI * 2); c.fill(); c.stroke();
      }
      // Dead black fan hole
      c.fillStyle = '#1E262C';
      c.beginPath(); c.arc(-10, 0, 46, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = '#73513D'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(-42, -26); c.lineTo(22, 26); c.moveTo(18, -32); c.lineTo(-34, 30); c.stroke();
      break;
    }

    case 'toilet': {
      // 24K Solid Gold Toilet: Gleaming gold everywhere — tank, lid, bowl, sparkles!
      c.fillStyle = PALETTE.gold;
      roundRectPath(c, -66, -78, 46, 82, 10);
      c.fill(); c.stroke();
      roundRectPath(c, -66, -4, 134, 52, 22);
      c.fill(); c.stroke();
      roundRectPath(c, -36, 42, 76, 38, 10);
      c.fill(); c.stroke();
      // Bright gold specular highlights
      c.fillStyle = '#FFF7CC';
      c.fillRect(-54, -64, 12, 52);
      c.fillRect(-38, 8, 72, 12);
      break;
    }

    case 'tub': {
      // Gold-Painted Leaky Red Tub: TOP HALF coated in shiny gold paint, BOTTOM HALF peeling red plastic + huge crack!
      c.save();
      c.beginPath();
      c.moveTo(-84, -42); c.lineTo(84, -42); c.lineTo(62, 58); c.lineTo(-62, 58);
      c.closePath();
      c.fillStyle = PALETTE.red;
      c.fill();
      c.clip();
      // Gold paint dripping over upper half!
      c.fillStyle = PALETTE.gold;
      c.beginPath();
      c.moveTo(-90, -50); c.lineTo(90, -50); c.lineTo(90, 4);
      c.quadraticCurveTo(55, 24, 35, -2);
      c.quadraticCurveTo(5, -22, -20, 14);
      c.quadraticCurveTo(-55, 28, -90, -4);
      c.closePath();
      c.fill();
      c.fillStyle = '#FFF7CC';
      c.fillRect(-62, -34, 96, 12);
      c.restore();

      // Outer rim & ugly bottom leak crack
      c.beginPath();
      c.moveTo(-84, -42); c.lineTo(84, -42); c.lineTo(62, 58); c.lineTo(-62, 58);
      c.closePath(); c.stroke();
      c.fillStyle = PALETTE.gold;
      roundRectPath(c, -92, -52, 184, 18, 9); c.fill(); c.stroke();
      // Broken hole at bottom
      c.fillStyle = '#111820';
      c.beginPath();
      c.moveTo(-8, 12); c.lineTo(14, 30); c.lineTo(2, 56); c.lineTo(-18, 38);
      c.closePath(); c.fill();
      break;
    }

    case 'watch': {
      // Antique Captain's Gold Pocket Watch
      c.fillStyle = PALETTE.gold;
      c.beginPath(); c.arc(0, -76, 18, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(0, 6, 72, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#FFFDF0';
      c.beginPath(); c.arc(0, 6, 52, 0, Math.PI * 2); c.fill(); c.stroke();
      // Gold hands & crown gleam
      c.strokeStyle = PALETTE.ink; c.lineWidth = 5;
      c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -28); c.moveTo(0, 6); c.lineTo(26, 16); c.stroke();
      c.fillStyle = PALETTE.gold;
      c.beginPath(); c.arc(0, 6, 8, 0, Math.PI * 2); c.fill(); c.stroke();
      break;
    }

    case 'trophy': {
      // Cheap Gold-Plated Plastic Cup: Shiny gold cup top, snapped gray cement base at bottom!
      c.fillStyle = PALETTE.gold;
      c.beginPath();
      c.moveTo(-58, -68); c.lineTo(58, -68); c.lineTo(36, 6); c.lineTo(-36, 6);
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#FFF7CC';
      c.fillRect(-38, -56, 16, 48);
      // Ugly broken gray plastic/cement base
      c.fillStyle = '#64748B';
      c.beginPath();
      c.moveTo(-46, 16); c.lineTo(44, 16); c.lineTo(56, 68); c.lineTo(-10, 58); c.lineTo(-52, 70);
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = PALETTE.red;
      c.font = '900 13px sans-serif'; c.textAlign = 'center';
      c.fillText('9.9包邮', 0, 48);
      break;
    }

    case 'key': {
      // Yacht Deed in Waterproof Titanium-Gold Briefcase
      c.fillStyle = PALETTE.teal;
      roundRectPath(c, -80, -56, 160, 118, 16);
      c.fill(); c.stroke();
      // Handle
      c.fillStyle = PALETTE.gold;
      roundRectPath(c, -32, -78, 64, 24, 8);
      c.fill(); c.stroke();
      // Giant gold crest in middle
      c.beginPath(); c.arc(0, 4, 38, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#FFF7CC';
      c.fillRect(-64, -40, 128, 10);
      break;
    }

    case 'speaker': {
      // Square-Dance Broken Speaker: Has a flashy teal LED ring (fools window into thinking it's high-tech!), torn cone inside!
      c.fillStyle = '#2B343B';
      roundRectPath(c, -66, -80, 132, 160, 16);
      c.fill(); c.stroke();
      // Flashy teal neon ring
      c.fillStyle = PALETTE.teal;
      c.beginPath(); c.arc(0, 8, 54, 0, Math.PI * 2); c.fill(); c.stroke();
      // Torn brown paper cone inside
      c.fillStyle = '#473C35';
      c.beginPath(); c.arc(0, 8, 36, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = PALETTE.red; c.lineWidth = 4;
      c.beginPath(); c.moveTo(-22, -6); c.lineTo(18, 22); c.stroke();
      break;
    }

    case 'core': {
      // Military Water Purifier Core: Teal pressurized cylinder + gold valve
      c.fillStyle = PALETTE.teal;
      roundRectPath(c, -48, -56, 96, 128, 28);
      c.fill(); c.stroke();
      c.fillStyle = PALETTE.gold;
      roundRectPath(c, -26, -82, 52, 28, 8);
      c.fill(); c.stroke();
      c.fillStyle = '#E6FFFB';
      c.fillRect(-30, -36, 16, 88);
      break;
    }

    case 'engine': {
      // Second-hand Boat Motor
      c.fillStyle = '#64748B';
      roundRectPath(c, -64, -64, 128, 110, 18);
      c.fill(); c.stroke();
      c.fillStyle = PALETTE.teal;
      c.beginPath(); c.arc(0, -10, 36, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#475569';
      roundRectPath(c, -22, 46, 44, 36, 6);
      c.fill(); c.stroke();
      break;
    }
  }

  c.restore();
}
