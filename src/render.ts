import { BOX_TIERS, GAME_CONFIG, HINT_META, ITEMS, PALETTE, getEndTitle } from './config.ts';
import type { ItemDef } from './config.ts';
import { getCurrentBoat, getNextBoat } from './logic.ts';
import type { GameState } from './logic.ts';
import { MudAndEffects } from './mud_fx.ts';

export interface HitZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  public fx: MudAndEffects;
  public hitZones: HitZone[] = [];

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D unavailable');
    this.ctx = context;
    this.fx = new MudAndEffects();
  }

  public render(state: GameState, tick: number): void {
    const c = this.ctx;
    const W = GAME_CONFIG.canvasWidth;
    const H = GAME_CONFIG.canvasHeight;
    this.hitZones = [];

    c.save();
    if (this.fx.shakeTime > 0) {
      this.fx.shakeTime--;
      c.translate((Math.random() - 0.5) * this.fx.shakeMag, (Math.random() - 0.5) * this.fx.shakeMag);
    }

    c.fillStyle = PALETTE.bgDeep;
    c.fillRect(-10, -10, W + 20, H + 20);
    c.fillStyle = PALETTE.bgSea;
    for (let i = 0; i < 4; i++) {
      c.fillRect(0, 148 + i * 155 + Math.sin(tick * 0.03 + i) * 5, W, 3);
    }

    this.drawHeader(state, tick);
    if (state.phase === 'PICK') this.drawPickPhase(state, tick);
    else if (state.phase === 'SUMMARY') this.drawSummaryPoster(state);
    else this.drawStageWorkbench(state, tick);

    this.fx.drawEffects(c);
    c.restore();
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  private drawCard(x: number, y: number, w: number, h: number, fill: string, border = PALETTE.ink, radius = 16): void {
    const c = this.ctx;
    c.fillStyle = PALETTE.ink;
    this.roundRect(x + 3, y + 4, w, h, radius);
    c.fill();
    c.fillStyle = fill;
    c.strokeStyle = border;
    c.lineWidth = 3;
    this.roundRect(x, y, w, h, radius);
    c.fill();
    c.stroke();
  }

  private drawHeader(state: GameState, tick: number): void {
    const c = this.ctx;
    const boat = getCurrentBoat(state.cash);
    const nextBoat = getNextBoat(state.cash);
    this.drawCard(14, 14, 377, 108, '#17384F');

    c.save();
    c.translate(52, 56 + Math.sin(tick * 0.07) * 3);
    c.fillStyle = state.cash >= 50000 ? PALETTE.gold : state.cash >= 16000 ? PALETTE.teal : PALETTE.red;
    c.strokeStyle = PALETTE.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-26, -6); c.lineTo(26, -6); c.lineTo(19, 16); c.lineTo(-19, 16);
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#FFD8B8';
    c.beginPath(); c.arc(0, -15, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();

    c.fillStyle = PALETTE.muted;
    c.font = 'bold 12px sans-serif';
    c.textAlign = 'left';
    c.fillText(`当前座驾：${boat.name}`, 92, 38);
    c.fillStyle = PALETTE.gold;
    c.font = '900 26px sans-serif';
    c.fillText(`¥${state.cash.toLocaleString()}`, 92, 70);
    c.fillStyle = PALETTE.paper;
    c.font = 'bold 13px sans-serif';
    c.textAlign = 'right';
    c.fillText(`第 ${state.round}/${GAME_CONFIG.totalRounds} 轮`, 376, 38);

    if (nextBoat) {
      const pct = Math.min(1, state.cash / nextBoat.minCash);
      c.fillStyle = '#0B1B26';
      this.roundRect(92, 84, 282, 16, 8); c.fill();
      c.fillStyle = PALETTE.teal;
      this.roundRect(92, 84, Math.max(14, 282 * pct), 16, 8); c.fill();
      c.fillStyle = PALETTE.paper;
      c.font = 'bold 11px sans-serif';
      c.textAlign = 'center';
      c.fillText(`距换【${nextBoat.name}】目标 ¥${nextBoat.minCash.toLocaleString()}`, 233, 96);
    } else {
      c.fillStyle = PALETTE.gold;
      c.font = 'bold 12px sans-serif';
      c.textAlign = 'left';
      c.fillText('已登顶全海首富座驾！继续刷新纪录！', 92, 98);
    }
  }

  private drawPickPhase(state: GameState, tick: number): void {
    const c = this.ctx;
    c.textAlign = 'center';
    if (state.rageFreeNext) {
      this.drawCard(22, 136, 361, 46, PALETTE.red);
      c.fillStyle = PALETTE.paper;
      c.font = '900 15px sans-serif';
      c.fillText('阿强破防暴走！本轮免单 + 必出稀有大货！', 202, 164);
    } else {
      c.fillStyle = PALETTE.paper;
      c.font = '900 19px sans-serif';
      c.fillText('海面漂来 3 个盲盒，捞哪一个？', 202, 164);
      c.fillStyle = PALETTE.muted;
      c.font = '13px sans-serif';
      c.fillText('点选盲盒 → 冲水擦开小窗 → 跟黑市贩子赌身价', 202, 186);
    }

    BOX_TIERS.forEach((box, idx) => {
      const y = 206 + idx * 142 + Math.sin(tick * 0.05 + idx) * 2;
      const cost = state.rageFreeNext ? 0 : box.cost;
      const affordable = state.cash >= cost;
      this.drawCard(24, y, 357, 124, affordable ? '#1A3E57' : '#132736');

      c.fillStyle = idx === 2 ? '#5B3E70' : idx === 1 ? '#6B4837' : PALETTE.mud;
      c.strokeStyle = PALETTE.ink; c.lineWidth = 3;
      c.beginPath(); c.arc(76, y + 62, 34 + idx * 3, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = PALETTE.gold; c.font = '900 20px sans-serif'; c.textAlign = 'center';
      c.fillText('?', 76, y + 69);

      c.textAlign = 'left';
      c.fillStyle = affordable ? PALETTE.paper : PALETTE.muted;
      c.font = '900 18px sans-serif';
      c.fillText(box.name, 128, y + 44);
      c.fillStyle = PALETTE.muted;
      c.font = '13px sans-serif';
      c.fillText(box.clue, 128, y + 68);

      const btnFill = !affordable ? '#263744' : state.rageFreeNext ? PALETTE.red : PALETTE.gold;
      this.drawCard(128, y + 80, 150, 32, btnFill, PALETTE.ink, 10);
      c.textAlign = 'center';
      c.fillStyle = !affordable ? PALETTE.muted : state.rageFreeNext ? PALETTE.paper : PALETTE.ink;
      c.font = '900 14px sans-serif';
      c.fillText(!affordable ? `差 ¥${cost - state.cash}` : cost === 0 ? '免费暴走打捞！' : `¥${cost} 打捞`, 203, y + 101);
      if (affordable) this.hitZones.push({ id: `pick:${box.id}`, x: 24, y, w: 357, h: 124 });
    });

    c.textAlign = 'center'; c.fillStyle = PALETTE.muted; c.font = '12px sans-serif';
    c.fillText(`本局已点亮图鉴：${state.discovered.size} / ${ITEMS.length}`, 202, 696);
  }

  private drawStageWorkbench(state: GameState, tick: number): void {
    const c = this.ctx;
    const item = state.currentItem!;
    const hint = HINT_META[item.windowHint];
    this.drawCard(24, 152, 357, 296, '#132B3D');

    if (state.phase === 'SCRUB' || state.phase === 'OFFER') {
      this.drawWindowHintSurface(item.windowHint, tick);
      c.drawImage(this.fx.mudCanvas, this.fx.boxCenter.x - 130, this.fx.boxCenter.y - 130);
    } else if (state.phase === 'REVEAL') {
      this.drawTrueItemGraphic(item, tick);
    }

    c.textAlign = 'center';
    if (state.phase === 'SCRUB') {
      const pct = Math.min(100, Math.round((state.scrubProgress / GAME_CONFIG.windowRevealRatio) * 100));
      c.fillStyle = PALETTE.gold; c.font = '900 20px sans-serif';
      c.fillText('按住盲盒滑动冲洗 · 擦开小窗验成色！', 202, 488);
      c.fillStyle = '#0A1822'; this.roundRect(52, 508, 301, 22, 11); c.fill();
      c.fillStyle = PALETTE.teal; this.roundRect(52, 508, Math.max(18, 301 * (pct / 100)), 22, 11); c.fill();
      c.fillStyle = PALETTE.paper; c.font = 'bold 12px sans-serif';
      c.fillText(`开窗进度 ${pct}%`, 202, 523);
      c.fillStyle = PALETTE.muted; c.font = '13px sans-serif';
      c.fillText(`本盒打捞成本：¥${state.currentCostPaid}`, 202, 560);
    } else if (state.phase === 'OFFER') {
      this.drawCard(24, 460, 357, 94, PALETTE.paper);
      c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif';
      c.fillText(`【${hint.label}】黑市贩子冲过来了：`, 202, 486);
      c.fillStyle = '#334155'; c.font = 'bold 13px sans-serif';
      c.fillText(`“${hint.dealerLine}”`, 202, 512);
      c.fillStyle = PALETTE.red; c.font = 'bold 12px sans-serif';
      c.fillText(`（你的成本：¥${state.currentCostPaid} · 贩子一口价：¥${state.dealerOffer.toLocaleString()}）`, 202, 538);

      this.drawCard(24, 570, 172, 112, PALETTE.green);
      c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif'; c.fillText('见好就收卖掉', 110, 608);
      c.font = '900 22px sans-serif'; c.fillText(`+¥${state.dealerOffer.toLocaleString()}`, 110, 640);
      c.font = 'bold 12px sans-serif'; c.fillText('落袋为安不赌了', 110, 665);
      this.hitZones.push({ id: 'act:sell', x: 24, y: 570, w: 172, h: 112 });

      this.drawCard(209, 570, 172, 112, PALETTE.gold);
      c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif'; c.fillText('不卖！全砸开！', 295, 608);
      c.font = '900 19px sans-serif'; c.fillStyle = PALETTE.red; c.fillText('赌十倍神物！', 295, 639);
      c.fillStyle = PALETTE.ink; c.font = 'bold 12px sans-serif'; c.fillText('一锤定生死', 295, 665);
      this.hitZones.push({ id: 'act:smash', x: 209, y: 570, w: 172, h: 112 });
    } else if (state.phase === 'REVEAL' && state.outcome) {
      const out = state.outcome;
      const win = out.netProfit >= 0;
      this.drawCard(24, 460, 357, 146, PALETTE.paper);
      c.fillStyle = win ? '#15803D' : PALETTE.red; c.font = '900 18px sans-serif';
      c.fillText(out.verdictTitle, 202, 490);
      c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif';
      c.fillText(`真身：【${item.name}】 真实身价 ¥${out.trueValue.toLocaleString()}`, 202, 518);
      c.fillStyle = '#334155'; c.font = '13px sans-serif';
      this.drawWrappedText(out.verdictSub, 202, 544, 325, 19);
      c.fillStyle = win ? '#15803D' : PALETTE.red; c.font = '900 15px sans-serif';
      c.fillText(`本轮净赚：${out.netProfit >= 0 ? '+' : ''}¥${out.netProfit.toLocaleString()}`, 202, 592);

      const isLast = state.round >= GAME_CONFIG.totalRounds || (state.cash < BOX_TIERS[0].cost && !state.rageFreeNext);
      this.drawCard(24, 622, 357, 68, PALETTE.gold);
      c.fillStyle = PALETTE.ink; c.font = '900 20px sans-serif';
      c.fillText(isLast ? '查看本局逆袭战报 →' : '继续打捞下一盒 →', 202, 663);
      this.hitZones.push({ id: 'act:next', x: 24, y: 622, w: 357, h: 68 });
    }
  }

  private drawWindowHintSurface(hint: 'gold' | 'tech' | 'rust', tick: number): void {
    const c = this.ctx;
    c.save();
    c.translate(this.fx.boxCenter.x, this.fx.boxCenter.y);
    c.fillStyle = hint === 'gold' ? PALETTE.gold : hint === 'tech' ? PALETTE.teal : '#5E6B73';
    c.strokeStyle = PALETTE.ink; c.lineWidth = 4;
    c.beginPath(); c.arc(0, 0, 82, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = hint === 'gold' ? '#FFF7CC' : hint === 'tech' ? '#E6FFFB' : '#3C464D';
    const shimmer = Math.sin(tick * 0.12) * 8;
    c.fillRect(-45 + shimmer, -40, 22, 80);
    c.fillRect(10 + shimmer, -30, 12, 65);
    c.restore();
  }

  private drawTrueItemGraphic(item: ItemDef, tick: number): void {
    const c = this.ctx;
    c.save();
    c.translate(this.fx.boxCenter.x, this.fx.boxCenter.y + Math.sin(tick * 0.08) * 4);
    if (item.tier === 'jackpot' || item.tier === 'rare') {
      c.fillStyle = item.tier === 'jackpot' ? 'rgba(255, 197, 61, 0.25)' : 'rgba(54, 207, 201, 0.22)';
      c.beginPath(); c.arc(0, 0, 104 + Math.sin(tick * 0.15) * 6, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = item.tier === 'jackpot' ? PALETTE.gold : item.tier === 'rare' ? PALETTE.teal : item.id === 'fake_tub' ? PALETTE.red : '#94A3B8';
    c.strokeStyle = PALETTE.ink; c.lineWidth = 4.5;

    if (item.shape === 'filter' || item.shape === 'core') {
      this.roundRect(-48, -68, 96, 136, 18); c.fill(); c.stroke();
      c.fillStyle = '#E6FFFB'; this.roundRect(-30, -38, 60, 56, 8); c.fill(); c.stroke();
      c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif'; c.textAlign = 'center'; c.fillText('SSR净水', 0, -4);
    } else if (item.shape === 'toilet') {
      this.roundRect(-46, -62, 34, 66, 8); c.fill(); c.stroke();
      this.roundRect(-46, 0, 96, 52, 22); c.fill(); c.stroke();
    } else if (item.shape === 'tub') {
      c.beginPath(); c.moveTo(-74, -22); c.lineTo(74, -22); c.lineTo(54, 46); c.lineTo(-54, 46); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-10, -20); c.lineTo(4, 10); c.lineTo(-8, 38); c.stroke();
    } else {
      c.beginPath(); c.arc(0, -6, 62, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    const tagBg = item.tier === 'jackpot' ? PALETTE.red : item.tier === 'rare' ? PALETTE.teal : '#334155';
    this.drawCard(-68, 68, 136, 30, tagBg, PALETTE.ink, 8);
    c.fillStyle = PALETTE.paper; c.font = '900 13px sans-serif'; c.textAlign = 'center';
    c.fillText(item.tier === 'jackpot' ? '传世大奖' : item.tier === 'rare' ? '稀有硬货' : item.tier === 'normal' ? '回本物件' : '坑爹破烂', 0, 88);
    c.restore();
  }

  private drawSummaryPoster(state: GameState): void {
    const c = this.ctx;
    const boat = getCurrentBoat(state.cash);
    const { title, comment } = getEndTitle(state.cash, state.discovered.size);
    this.drawCard(24, 142, 357, 392, PALETTE.paper);
    c.textAlign = 'center';
    c.fillStyle = PALETTE.red; c.font = '900 14px sans-serif'; c.fillText('—— 本局深海打捞战报 ——', 202, 178);
    c.fillStyle = PALETTE.ink; c.font = '900 23px sans-serif'; c.fillText(title, 202, 218);
    this.drawCard(48, 240, 309, 132, '#FFF7E0', PALETTE.ink, 14);
    c.fillStyle = '#475569'; c.font = 'bold 13px sans-serif'; c.fillText('最终资产 & 座驾', 202, 268);
    c.fillStyle = PALETTE.red; c.font = '900 32px sans-serif'; c.fillText(`¥${state.cash.toLocaleString()}`, 202, 308);
    c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif'; c.fillText(`座驾：${boat.name}`, 202, 342);
    c.fillStyle = '#334155'; c.font = 'bold 14px sans-serif'; this.drawWrappedText(comment, 202, 408, 305, 22);
    c.fillStyle = '#64748B'; c.font = 'bold 13px sans-serif';
    c.fillText(`最高峰值：¥${state.peakCash.toLocaleString()} · 图鉴：${state.discovered.size}/${ITEMS.length}`, 202, 498);

    this.drawCard(24, 554, 357, 56, PALETTE.teal);
    c.fillStyle = PALETTE.ink; c.font = '900 17px sans-serif'; c.fillText('复制毒舌战报发群挑战好友', 202, 588);
    this.hitZones.push({ id: 'act:share', x: 24, y: 554, w: 357, h: 56 });

    this.drawCard(24, 624, 357, 68, PALETTE.gold);
    c.fillStyle = PALETTE.ink; c.font = '900 21px sans-serif'; c.fillText('不服气！0.1 秒再来一局', 202, 665);
    this.hitZones.push({ id: 'act:restart', x: 24, y: 624, w: 357, h: 68 });
  }

  private drawWrappedText(text: string, cx: number, y: number, maxW: number, lineH: number): void {
    const c = this.ctx;
    let line = '';
    let curY = y;
    for (const ch of text) {
      const test = line + ch;
      if (c.measureText(test).width > maxW && line.length > 0) {
        c.fillText(line, cx, curY); line = ch; curY += lineH;
      } else line = test;
    }
    if (line) c.fillText(line, cx, curY);
  }
}
