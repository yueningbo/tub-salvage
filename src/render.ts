import {
  GAME_CONFIG,
  HINT_META,
  ITEMS,
  PALETTE,
  fmtMoney,
  fmtSignedMoney,
  getBoxTiersForDay,
  getEndTitle,
  getRentForDay
} from './config.ts';
import { getCurrentBoat } from './logic.ts';
import type { GameState } from './logic.ts';
import { MudAndEffects } from './mud_fx.ts';

export interface HitZone { id: string; x: number; y: number; w: number; h: number; }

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

  public render(state: GameState, tick: number, isPointerDown: boolean): void {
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
    else if (state.phase === 'DAY_SETTLE') this.drawDaySettle(state);
    else if (state.phase === 'SUMMARY') this.drawSummaryPoster(state);
    else this.drawStageWorkbench(state, tick);

    if (state.showCodex) {
      this.drawCodexModal(state);
    }

    const scrubbing = isPointerDown && (state.phase === 'SCRUB_1' || state.phase === 'SCRUB_2') && !state.showCodex;
    this.fx.drawEffects(c, scrubbing);
    c.restore();
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  private drawCard(x: number, y: number, w: number, h: number, fill: string, border = PALETTE.ink, radius = 16): void {
    const c = this.ctx;
    c.fillStyle = PALETTE.ink; this.roundRect(x + 3, y + 4, w, h, radius); c.fill();
    c.fillStyle = fill; c.strokeStyle = border; c.lineWidth = 3;
    this.roundRect(x, y, w, h, radius); c.fill(); c.stroke();
  }

  private drawOutlinedText(text: string, x: number, y: number, fill: string, font: string, maxW?: number): void {
    const c = this.ctx;
    c.font = font; c.textAlign = 'center';
    c.strokeStyle = PALETTE.ink; c.lineWidth = 4; c.lineJoin = 'round';
    c.strokeText(text, x, y, maxW);
    c.fillStyle = fill;
    c.fillText(text, x, y, maxW);
  }

  private drawBoatIcon(kind: 0 | 1 | 2 | 3 | 4, cx: number, cy: number): void {
    const c = this.ctx;
    c.save(); c.translate(cx, cy); c.strokeStyle = PALETTE.ink; c.lineWidth = 2.8;
    if (kind === 0) {
      // Red plastic tub
      c.fillStyle = PALETTE.red;
      c.beginPath(); c.moveTo(-24, -4); c.lineTo(24, -4); c.lineTo(17, 16); c.lineTo(-17, 16); c.closePath(); c.fill(); c.stroke();
    } else if (kind === 1) {
      // Wooden raft with logs & pole
      c.fillStyle = '#A66E38';
      this.roundRect(-27, 2, 54, 14, 5); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-10, 2); c.lineTo(-10, 16); c.moveTo(10, 2); c.lineTo(10, 16); c.stroke();
      c.fillStyle = PALETTE.paper; c.fillRect(8, -22, 16, 18); c.strokeRect(8, -22, 16, 18);
    } else if (kind === 2) {
      // Sleek teal speedboat
      c.fillStyle = PALETTE.teal;
      c.beginPath(); c.moveTo(-28, 2); c.lineTo(20, 2); c.lineTo(30, -5); c.lineTo(18, 16); c.lineTo(-24, 16); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = PALETTE.paper; c.fillRect(-12, -10, 18, 12); c.strokeRect(-12, -10, 18, 12);
    } else {
      // Luxury golden yacht / palace
      c.fillStyle = PALETTE.gold;
      c.beginPath(); c.moveTo(-28, 2); c.lineTo(28, 2); c.lineTo(20, 18); c.lineTo(-22, 18); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = PALETTE.paper; this.roundRect(-18, -12, 34, 14, 4); c.fill(); c.stroke();
      c.fillStyle = kind === 4 ? PALETTE.red : PALETTE.teal;
      this.roundRect(-10, -24, 20, 12, 3); c.fill(); c.stroke();
    }
    if (kind <= 1) {
      c.fillStyle = '#FFD8B8'; c.beginPath(); c.arc(-2, -13, 9, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    c.restore();
  }

  private drawHeader(state: GameState, tick: number): void {
    const c = this.ctx;
    const boat = getCurrentBoat(state.peakCash);
    const rentMet = state.cash >= state.rentDue;
    this.drawCard(14, 14, 377, 112, '#17384F');
    this.drawBoatIcon(boat.iconKind, 52, 60 + Math.sin(tick * 0.07) * 3);

    c.fillStyle = PALETTE.muted; c.font = 'bold 12px sans-serif'; c.textAlign = 'left';
    c.fillText(`第 ${state.day} 天 · ${boat.name}`, 92, 37);
    c.fillStyle = PALETTE.gold; c.font = '900 26px sans-serif';
    c.fillText(fmtMoney(state.cash), 92, 69);
    c.fillStyle = PALETTE.paper; c.font = 'bold 12px sans-serif'; c.textAlign = 'right';
    c.fillText(`今日第 ${state.boxInDay}/${GAME_CONFIG.boxesPerDay} 盒`, 376, 37);

    const pct = Math.min(1, state.cash / state.rentDue);
    c.fillStyle = '#0B1B26'; this.roundRect(92, 84, 282, 24, 9); c.fill();
    c.fillStyle = rentMet ? PALETTE.green : PALETTE.red;
    this.roundRect(92, 84, Math.max(16, 282 * pct), 24, 9); c.fill();

    const barTxt = rentMet
      ? `✓ 今晚房租 ${fmtMoney(state.rentDue)} 已够！冲大货`
      : `今晚房租 ${fmtMoney(state.rentDue)} · 还差 ${fmtMoney(state.rentDue - state.cash)}`;
    this.drawOutlinedText(barTxt, 233, 100, PALETTE.paper, '900 12px sans-serif', 274);
  }

  private drawBoxThumb(kind: 0 | 1 | 2, cx: number, cy: number): void {
    const c = this.ctx;
    c.save(); c.translate(cx, cy); c.strokeStyle = PALETTE.ink; c.lineWidth = 3;
    if (kind === 0) {
      c.fillStyle = PALETTE.mud; c.beginPath(); c.arc(0, 0, 32, 0, Math.PI * 2); c.fill(); c.stroke();
    } else if (kind === 1) {
      c.fillStyle = '#6B4433'; this.roundRect(-32, -28, 64, 56, 8); c.fill(); c.stroke();
      c.fillStyle = '#4A2E22'; c.fillRect(-30, -6, 60, 12);
    } else {
      c.fillStyle = '#4A2F5E'; this.roundRect(-34, -30, 68, 60, 12); c.fill(); c.stroke();
      c.fillStyle = PALETTE.gold; c.fillRect(-9, -10, 18, 22); c.strokeRect(-9, -10, 18, 22);
    }
    this.drawOutlinedText('?', 0, 7, PALETTE.gold, '900 20px sans-serif');
    c.restore();
  }

  private drawPickPhase(state: GameState, tick: number): void {
    const c = this.ctx;
    const tiers = getBoxTiersForDay(state.day);
    c.textAlign = 'center';
    if (state.rageFreeNext) {
      this.drawCard(22, 140, 361, 46, PALETTE.red);
      c.fillStyle = PALETTE.paper; c.font = '900 15px sans-serif';
      c.fillText('破防暴走！本盒免单 + 必出稀有大货！', 202, 168, 344);
    } else {
      c.fillStyle = PALETTE.paper; c.font = '900 19px sans-serif';
      c.fillText(`第 ${state.day} 天：挑 1 个盲盒冲水开窗`, 202, 164);
      c.fillStyle = PALETTE.muted; c.font = '13px sans-serif';
      c.fillText(state.day >= 3 ? '已解锁高阶深海盲盒，敢赌才能扛住高租' : '擦出一角看成色 · 卖高价或一锤全砸开', 202, 186);
    }

    tiers.forEach((box, idx) => {
      const y = 204 + idx * 140 + Math.sin(tick * 0.05 + idx) * 2;
      const cost = state.rageFreeNext ? 0 : box.cost;
      const affordable = state.cash >= cost;
      this.drawCard(24, y, 357, 122, affordable ? '#1A3E57' : '#132736');
      this.drawBoxThumb(box.visualKind, 76, y + 61);

      c.textAlign = 'left';
      c.fillStyle = affordable ? PALETTE.paper : PALETTE.muted; c.font = '900 18px sans-serif';
      c.fillText(box.name, 128, y + 42, 238);
      c.fillStyle = PALETTE.muted; c.font = '13px sans-serif';
      c.fillText(box.clue, 128, y + 66, 238);

      const btnFill = !affordable ? '#263744' : state.rageFreeNext ? PALETTE.red : PALETTE.gold;
      this.drawCard(128, y + 78, 198, 32, btnFill, PALETTE.ink, 10);
      c.textAlign = 'center';
      c.fillStyle = !affordable ? PALETTE.muted : state.rageFreeNext ? PALETTE.paper : PALETTE.ink;
      c.font = '900 13px sans-serif';
      const label = !affordable
        ? `${fmtMoney(cost)}（差 ${fmtMoney(cost - state.cash)}）`
        : cost === 0 ? '免费暴走打捞！' : `${fmtMoney(cost)} 打捞`;
      c.fillText(label, 227, y + 99, 188);
      if (affordable) this.hitZones.push({ id: `pick:${box.id}`, x: 24, y, w: 357, h: 122 });
    });

    // Clickable Codex Bar
    this.drawCard(92, 646, 221, 44, '#17384F', PALETTE.teal, 12);
    c.textAlign = 'center'; c.fillStyle = PALETTE.teal; c.font = '900 14px sans-serif';
    c.fillText(`查看收集图鉴 (${state.discovered.size}/${ITEMS.length})`, 202, 673);
    this.hitZones.push({ id: 'act:codex', x: 92, y: 646, w: 221, h: 44 });
  }

  private drawStageWorkbench(state: GameState, tick: number): void {
    const c = this.ctx;
    const item = state.currentItem!;
    const hint = HINT_META[state.seenHint];
    this.drawCard(24, 142, 357, 304, '#132B3D');

    const ox = this.fx.boxCenter.x - 130;
    const oy = this.fx.boxCenter.y - 130;

    if (state.phase === 'REVEAL' && (item.tier === 'jackpot' || item.tier === 'rare')) {
      c.fillStyle = item.tier === 'jackpot' ? 'rgba(255, 197, 61, 0.24)' : 'rgba(54, 207, 201, 0.2)';
      c.beginPath(); c.arc(this.fx.boxCenter.x, this.fx.boxCenter.y, 108 + Math.sin(tick * 0.14) * 5, 0, Math.PI * 2); c.fill();
    }

    c.drawImage(this.fx.itemCanvas, ox, oy);
    if (state.phase !== 'REVEAL') {
      c.drawImage(this.fx.mudCanvas, ox, oy);
    } else {
      const tagBg = item.tier === 'jackpot' ? PALETTE.red : item.tier === 'rare' ? PALETTE.teal : '#334155';
      this.drawCard(this.fx.boxCenter.x - 66, 150, 132, 28, tagBg, PALETTE.ink, 8);
      c.fillStyle = PALETTE.paper; c.font = '900 12px sans-serif'; c.textAlign = 'center';
      c.fillText(item.tier === 'jackpot' ? '传世大奖' : item.tier === 'rare' ? '稀有硬货' : item.tier === 'normal' ? '回本物件' : '坑爹破烂', this.fx.boxCenter.x, 168);
    }

    c.textAlign = 'center';
    if (state.phase === 'SCRUB_1' || state.phase === 'SCRUB_2') {
      const isS2 = state.phase === 'SCRUB_2';
      const startR = isS2 ? GAME_CONFIG.window1Ratio : 0;
      const targetR = isS2 ? GAME_CONFIG.window2Ratio : GAME_CONFIG.window1Ratio;
      const left = Math.max(0, Math.min(100, 100 - Math.round(((state.scrubProgress - startR) / (targetR - startR)) * 100)));

      c.fillStyle = PALETTE.gold; c.font = '900 19px sans-serif';
      c.fillText(isS2 ? '第 2 窗加码！按住再冲开一块！' : '按住盲盒来回冲水 · 擦出一角验货！', 202, 486, 360);
      c.fillStyle = '#0A1822'; this.roundRect(44, 506, 317, 26, 11); c.fill();
      if (left > 0) {
        c.fillStyle = isS2 ? PALETTE.gold : PALETTE.teal;
        this.roundRect(44, 506, Math.max(18, 317 * (left / 100)), 26, 11); c.fill();
      }
      const barTxt = isS2 ? `二窗水量 ${left}%（初轮报价 ${fmtMoney(state.offer1)}）` : `一窗水量 ${left}%（擦哪露哪）`;
      this.drawOutlinedText(barTxt, 202, 524, PALETTE.paper, '900 13px sans-serif', 306);
      c.fillStyle = PALETTE.muted; c.font = '13px sans-serif';
      c.fillText(`本盒打捞成本：${fmtMoney(state.currentCostPaid)}`, 202, 560);
    } else if (state.phase === 'OFFER_1' || state.phase === 'OFFER_2') {
      const isS2 = state.phase === 'OFFER_2';
      const deltaUp = state.offerDelta >= 0;
      const line = !isS2 ? hint.dealer1 : deltaUp ? hint.dealer2Up : hint.dealer2Down;
      const isProfitOffer = state.dealerOffer >= state.currentCostPaid;
      const rentMet = state.cash >= state.rentDue;

      this.drawCard(24, 456, 357, 102, PALETTE.paper);
      c.fillStyle = isS2 ? (deltaUp ? '#15803D' : PALETTE.red) : (state.seenHint === 'flaw' ? PALETTE.red : PALETTE.ink);
      c.font = '900 15px sans-serif';
      const head = isS2
        ? (deltaUp ? `二窗追价！涨了 ${fmtSignedMoney(state.offerDelta)}！` : `露馅砍价！暴跌 ${fmtSignedMoney(state.offerDelta)}！`)
        : `第 1 窗 · ${hint.label}`;
      c.fillText(head, 202, 482, 336);
      c.fillStyle = '#334155'; c.font = 'bold 13px sans-serif';
      this.drawWrappedText(`“${line}”`, 202, 506, 326, 19);
      c.fillStyle = '#64748B'; c.font = 'bold 12px sans-serif';
      c.fillText(`成本 ${fmtMoney(state.currentCostPaid)} · 当前报价 ${fmtMoney(state.dealerOffer)}`, 202, 548, 336);

      // Left button: Green when profit, Cool Slate when cutting loss!
      this.drawCard(24, 572, 172, 114, isProfitOffer ? PALETTE.green : '#475569');
      c.fillStyle = isProfitOffer ? PALETTE.ink : PALETTE.paper; c.font = '900 16px sans-serif';
      c.fillText(isProfitOffer ? '见好就收卖掉' : '认亏止损卖掉', 110, 608, 156);
      c.font = '900 22px sans-serif';
      c.fillText(fmtSignedMoney(state.dealerOffer), 110, 641, 156);
      c.font = 'bold 12px sans-serif';
      c.fillText(!isProfitOffer ? '回点本钱保命' : rentMet ? '稳拿利润冲大盒' : '先凑今晚房租', 110, 668, 156);
      this.hitZones.push({ id: 'act:sell', x: 24, y: 572, w: 172, h: 114 });

      // Right button
      this.drawCard(209, 572, 172, 114, isS2 ? PALETTE.red : PALETTE.gold);
      c.fillStyle = isS2 ? PALETTE.paper : PALETTE.ink; c.font = '900 16px sans-serif';
      c.fillText(isS2 ? '不卖！一锤全开！' : '不卖！再冲一窗！', 295, 608, 156);
      c.font = '900 18px sans-serif';
      c.fillStyle = isS2 ? PALETTE.gold : PALETTE.red;
      c.fillText(isS2 ? '全吃满额身价！' : (state.seenHint === 'flaw' ? '看有没有反转！' : '赌贩子追高价！'), 295, 641, 156);
      c.fillStyle = isS2 ? PALETTE.paper : PALETTE.ink; c.font = 'bold 12px sans-serif';
      c.fillText(isS2 ? '一锤定生死' : '也可能擦出破底', 295, 668, 156);
      this.hitZones.push({ id: isS2 ? 'act:smash' : 'act:window2', x: 209, y: 572, w: 172, h: 114 });
    } else if (state.phase === 'REVEAL' && state.outcome) {
      const out = state.outcome;
      this.drawCard(24, 456, 357, 150, PALETTE.paper);
      c.fillStyle = out.isPositiveMood ? '#15803D' : PALETTE.red; c.font = '900 18px sans-serif';
      c.fillText(out.verdictTitle, 202, 486, 336);
      c.fillStyle = PALETTE.ink; c.font = '900 15px sans-serif';
      c.fillText(`真身：【${item.name}】 身价 ${fmtMoney(out.trueValue)}`, 202, 513, 336);
      c.fillStyle = '#334155'; c.font = '13px sans-serif';
      this.drawWrappedText(out.verdictSub, 202, 539, 326, 19);
      c.fillStyle = out.netProfit >= 0 ? '#15803D' : PALETTE.red; c.font = '900 15px sans-serif';
      c.fillText(`本盒盈亏：${fmtSignedMoney(out.netProfit)}`, 202, 594, 336);

      const minBox = getBoxTiersForDay(state.day)[0].cost;
      const dayEnds = state.boxInDay >= GAME_CONFIG.boxesPerDay || (state.cash < minBox && !state.rageFreeNext);
      this.drawCard(24, 622, 357, 68, dayEnds ? PALETTE.red : PALETTE.gold);
      c.fillStyle = dayEnds ? PALETTE.paper : PALETTE.ink; c.font = '900 20px sans-serif';
      c.fillText(dayEnds ? `前往第 ${state.day} 天收租结算 →` : '捞今日第 2 个盲盒 →', 202, 663);
      this.hitZones.push({ id: 'act:next', x: 24, y: 622, w: 357, h: 68 });
    }
  }

  private drawDaySettle(state: GameState): void {
    const c = this.ctx;
    const pass = state.cash >= state.rentDue;
    const nextRent = getRentForDay(state.day + 1);
    const nextMinBox = getBoxTiersForDay(state.day + 1)[0].cost;
    const carry = Math.max(GAME_CONFIG.dailyAllowanceFloor, nextMinBox, state.cash - state.rentDue);

    this.drawCard(24, 156, 357, 384, PALETTE.paper);
    c.textAlign = 'center';
    c.fillStyle = pass ? '#15803D' : PALETTE.red; c.font = '900 24px sans-serif';
    c.fillText(pass ? `第 ${state.day} 天收租：顺利过关！` : `第 ${state.day} 天收租：交不起房租！`, 202, 214, 336);

    this.drawCard(50, 246, 305, 166, pass ? '#F0FDF4' : '#FEF2F2', PALETTE.ink, 14);
    c.fillStyle = '#475569'; c.font = 'bold 14px sans-serif'; c.fillText(`当前持有现金：${fmtMoney(state.cash)}`, 202, 286);
    c.fillStyle = PALETTE.red; c.font = '900 18px sans-serif'; c.fillText(`扣除今日房租：-${fmtMoney(state.rentDue)}`, 202, 324);
    c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif';
    c.fillText(pass ? `次日结转启动金：${fmtMoney(carry)}` : `房租缺口：-${fmtMoney(state.rentDue - state.cash)}`, 202, 364);
    c.fillStyle = '#64748B'; c.font = 'bold 12px sans-serif';
    c.fillText(pass ? `明日新租金目标：${fmtMoney(nextRent)}` : '未能凑齐当日海面停泊租金', 202, 396);

    c.fillStyle = '#334155'; c.font = 'bold 14px sans-serif';
    this.drawWrappedText(
      pass ? (state.day === 2 ? '新海域已开启！明天解锁更高倍率大盲盒！' : '房东收完钱走了，明天租金继续飙升！') : '船具全被房东抵债，只能重头再赌！',
      202, 462, 310, 22
    );

    this.drawCard(24, 566, 357, 74, pass ? PALETTE.gold : PALETTE.red);
    c.fillStyle = pass ? PALETTE.ink : PALETTE.paper; c.font = '900 21px sans-serif';
    c.fillText(pass ? `交租！闯进第 ${state.day + 1} 天 →` : '查看本局毒舌战报 →', 202, 610);
    this.hitZones.push({ id: 'act:settle', x: 24, y: 566, w: 357, h: 74 });
  }

  private drawSummaryPoster(state: GameState): void {
    const c = this.ctx;
    const boat = getCurrentBoat(state.peakCash);
    const { title, comment } = getEndTitle(state.daysSurvived, state.peakCash);
    this.drawCard(24, 142, 357, 392, PALETTE.paper);
    c.textAlign = 'center';
    c.fillStyle = PALETTE.red; c.font = '900 14px sans-serif'; c.fillText('—— 海上收租生存战报 ——', 202, 178);
    c.fillStyle = PALETTE.ink; c.font = '900 22px sans-serif'; c.fillText(title, 202, 218, 336);

    this.drawCard(48, 240, 309, 134, '#FFF7E0', PALETTE.ink, 14);
    c.fillStyle = '#475569'; c.font = 'bold 13px sans-serif'; c.fillText('硬扛收租天数 & 最高身价', 202, 268);
    c.fillStyle = PALETTE.red; c.font = '900 28px sans-serif';
    c.fillText(`活过 ${state.daysSurvived} 天 · ${fmtMoney(state.peakCash)}`, 202, 308, 294);
    c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif'; c.fillText(`最高座驾：${boat.name}`, 202, 344);

    c.fillStyle = '#334155'; c.font = 'bold 14px sans-serif'; this.drawWrappedText(comment, 202, 410, 305, 22);
    c.fillStyle = '#64748B'; c.font = 'bold 13px sans-serif';
    c.fillText(`倒在第 ${state.day} 天（差 ${fmtMoney(Math.max(0, state.rentDue - state.cash))}）· 图鉴 ${state.discovered.size}/${ITEMS.length}`, 202, 498, 336);

    this.drawCard(24, 554, 357, 56, PALETTE.teal);
    c.fillStyle = PALETTE.ink; c.font = '900 17px sans-serif'; c.fillText('复制毒舌战报发群挑战好友', 202, 588);
    this.hitZones.push({ id: 'act:share', x: 24, y: 554, w: 357, h: 56 });

    this.drawCard(24, 624, 357, 68, PALETTE.gold);
    c.fillStyle = PALETTE.ink; c.font = '900 21px sans-serif'; c.fillText('不服气！0.1 秒再来一局', 202, 665);
    this.hitZones.push({ id: 'act:restart', x: 24, y: 624, w: 357, h: 68 });
  }

  private drawCodexModal(state: GameState): void {
    const c = this.ctx;
    this.hitZones = [];
    c.fillStyle = 'rgba(7, 19, 28, 0.86)';
    c.fillRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);

    this.drawCard(18, 42, 369, 636, '#132B3D', PALETTE.teal, 18);
    c.textAlign = 'center'; c.fillStyle = PALETTE.gold; c.font = '900 20px sans-serif';
    c.fillText(`深海打捞图鉴 (${state.discovered.size}/${ITEMS.length})`, 202, 80);

    ITEMS.forEach((it, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 32 + col * 174;
      const y = 102 + row * 71;
      const unlocked = state.discovered.has(it.id);
      this.drawCard(x, y, 166, 61, unlocked ? '#1E4159' : '#0E202E', PALETTE.ink, 10);
      c.textAlign = 'left';
      c.fillStyle = !unlocked ? PALETTE.muted : it.tier === 'jackpot' ? PALETTE.gold : it.tier === 'rare' ? PALETTE.teal : PALETTE.paper;
      c.font = '900 13px sans-serif';
      c.fillText(unlocked ? it.name : '??? 神秘盲盒物', x + 10, y + 26, 146);
      c.fillStyle = PALETTE.muted; c.font = 'bold 11px sans-serif';
      c.fillText(unlocked ? `基础身价 ${fmtMoney(it.baseValue)}` : (it.tier === 'jackpot' ? '传世大奖 · 未点亮' : '普通/稀有 · 未点亮'), x + 10, y + 47, 146);
    });

    this.drawCard(102, 614, 201, 46, PALETTE.gold, PALETTE.ink, 12);
    c.textAlign = 'center'; c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif';
    c.fillText('关闭图鉴', 202, 643);
    this.hitZones.push({ id: 'act:codex_close', x: 0, y: 0, w: GAME_CONFIG.canvasWidth, h: GAME_CONFIG.canvasHeight });
  }

  // Smart Chinese text wrapper: never orphan punctuation or split numbers/money tokens!
  private drawWrappedText(text: string, cx: number, y: number, maxW: number, lineH: number): void {
    const c = this.ctx;
    const tokens = text.match(/[-+]?¥[\d,]+|[A-Za-z0-9.%]+|./g) || [];
    const noLineStart = new Set(['！', '？', '，', '。', '”', '）', '】', '：', '、', '!', '?', ',']);
    const lines: string[] = [];
    let cur = '';
    for (const tk of tokens) {
      const test = cur + tk;
      if (c.measureText(test).width > maxW && cur.length > 0) {
        if (noLineStart.has(tk)) {
          lines.push(test); cur = '';
        } else {
          lines.push(cur); cur = tk;
        }
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    lines.forEach((ln, idx) => c.fillText(ln, cx, y + idx * lineH, maxW + 12));
  }
}
