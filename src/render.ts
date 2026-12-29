import { BOX_TIERS, GAME_CONFIG, HINT_META, ITEMS, PALETTE, getEndTitle } from './config.ts';
import { getCurrentBoat } from './logic.ts';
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
    else if (state.phase === 'DAY_SETTLE') this.drawDaySettle(state);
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
    const boat = getCurrentBoat(state.peakCash);
    const rentMet = state.cash >= state.rentDue;
    this.drawCard(14, 14, 377, 112, '#17384F');

    c.save();
    c.translate(52, 58 + Math.sin(tick * 0.07) * 3);
    c.fillStyle = state.peakCash >= 58000 ? PALETTE.gold : state.peakCash >= 18000 ? PALETTE.teal : PALETTE.red;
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
    c.fillText(`第 ${state.day} 天 · ${boat.name}`, 92, 37);

    c.fillStyle = PALETTE.gold;
    c.font = '900 26px sans-serif';
    c.fillText(`¥${state.cash.toLocaleString()}`, 92, 69);

    c.fillStyle = PALETTE.paper;
    c.font = 'bold 12px sans-serif';
    c.textAlign = 'right';
    c.fillText(`今日第 ${state.boxInDay}/${GAME_CONFIG.boxesPerDay} 盒`, 376, 37);

    // Daily Rent Pressure Bar (Red when short, Green when safe!)
    const pct = Math.min(1, state.cash / state.rentDue);
    c.fillStyle = '#0B1B26';
    this.roundRect(92, 84, 282, 22, 9); c.fill();
    c.fillStyle = rentMet ? PALETTE.green : PALETTE.red;
    this.roundRect(92, 84, Math.max(16, 282 * pct), 22, 9); c.fill();
    c.fillStyle = PALETTE.paper;
    c.font = '900 12px sans-serif';
    c.textAlign = 'center';
    c.fillText(
      rentMet
        ? `✓ 今晚租金 ¥${state.rentDue.toLocaleString()} 已凑够！继续冲暴富`
        : `⚠ 今晚必交房租 ¥${state.rentDue.toLocaleString()}（还差 ¥${(state.rentDue - state.cash).toLocaleString()}）`,
      233,
      99
    );
  }

  private drawPickPhase(state: GameState, tick: number): void {
    const c = this.ctx;
    c.textAlign = 'center';
    if (state.rageFreeNext) {
      this.drawCard(22, 140, 361, 46, PALETTE.red);
      c.fillStyle = PALETTE.paper; c.font = '900 15px sans-serif';
      c.fillText('🔥 阿强破防暴走！本盒免单 + 必出稀有大货！', 202, 168);
    } else {
      c.fillStyle = PALETTE.paper; c.font = '900 19px sans-serif';
      c.fillText(`第 ${state.day} 天打捞：选 1 个深海盲盒`, 202, 164);
      c.fillStyle = PALETTE.muted; c.font = '13px sans-serif';
      c.fillText('两段加码开窗 · 卖高价还房租，或全砸开赌神物', 202, 186);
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
      c.fillStyle = affordable ? PALETTE.paper : PALETTE.muted; c.font = '900 18px sans-serif';
      c.fillText(box.name, 128, y + 44);
      c.fillStyle = PALETTE.muted; c.font = '13px sans-serif';
      c.fillText(box.clue, 128, y + 68);

      const btnFill = !affordable ? '#263744' : state.rageFreeNext ? PALETTE.red : PALETTE.gold;
      this.drawCard(128, y + 80, 154, 32, btnFill, PALETTE.ink, 10);
      c.textAlign = 'center';
      c.fillStyle = !affordable ? PALETTE.muted : state.rageFreeNext ? PALETTE.paper : PALETTE.ink;
      c.font = '900 14px sans-serif';
      c.fillText(!affordable ? `差 ¥${cost - state.cash}` : cost === 0 ? '免费暴走打捞！' : `¥${cost} 打捞`, 205, y + 101);
      if (affordable) this.hitZones.push({ id: `pick:${box.id}`, x: 24, y, w: 357, h: 124 });
    });

    c.textAlign = 'center'; c.fillStyle = PALETTE.muted; c.font = '12px sans-serif';
    c.fillText(`已活过 ${state.daysSurvived} 天 · 图鉴 ${state.discovered.size}/${ITEMS.length} · 物品已随机旋转防背板`, 202, 696);
  }

  private drawStageWorkbench(state: GameState, tick: number): void {
    const c = this.ctx;
    const item = state.currentItem!;
    const hint = HINT_META[state.seenHint];
    this.drawCard(24, 144, 357, 304, '#132B3D');

    const ox = this.fx.boxCenter.x - 130;
    const oy = this.fx.boxCenter.y - 130;

    if (state.phase === 'REVEAL' && (item.tier === 'jackpot' || item.tier === 'rare')) {
      c.fillStyle = item.tier === 'jackpot' ? 'rgba(255, 197, 61, 0.22)' : 'rgba(54, 207, 201, 0.2)';
      c.beginPath(); c.arc(this.fx.boxCenter.x, this.fx.boxCenter.y, 108 + Math.sin(tick * 0.14) * 5, 0, Math.PI * 2); c.fill();
    }

    c.drawImage(this.fx.itemCanvas, ox, oy);
    if (state.phase !== 'REVEAL') {
      c.drawImage(this.fx.mudCanvas, ox, oy);
    } else {
      this.fx.drawWindowFootprint(c);
      const tagBg = item.tier === 'jackpot' ? PALETTE.red : item.tier === 'rare' ? PALETTE.teal : '#334155';
      this.drawCard(this.fx.boxCenter.x - 66, 152, 132, 28, tagBg, PALETTE.ink, 8);
      c.fillStyle = PALETTE.paper; c.font = '900 12px sans-serif'; c.textAlign = 'center';
      c.fillText(item.tier === 'jackpot' ? '传世大奖' : item.tier === 'rare' ? '稀有硬货' : item.tier === 'normal' ? '回本物件' : '坑爹破烂', this.fx.boxCenter.x, 170);
    }

    c.textAlign = 'center';
    if (state.phase === 'SCRUB_1' || state.phase === 'SCRUB_2') {
      const isStage2 = state.phase === 'SCRUB_2';
      const startR = isStage2 ? GAME_CONFIG.window1Ratio : 0;
      const targetR = isStage2 ? GAME_CONFIG.window2Ratio : GAME_CONFIG.window1Ratio;
      const left = Math.max(0, 100 - Math.round(((state.scrubProgress - startR) / (targetR - startR)) * 100));

      c.fillStyle = PALETTE.gold; c.font = '900 19px sans-serif';
      c.fillText(isStage2 ? '第 2 窗加码！再冲开一块，看涨还是露馅！' : '第 1 窗试探：选个位置冲开一小角！', 202, 486);
      c.fillStyle = '#0A1822'; this.roundRect(52, 506, 301, 22, 11); c.fill();
      if (left > 0) {
        c.fillStyle = isStage2 ? PALETTE.gold : PALETTE.teal;
        this.roundRect(52, 506, Math.max(18, 301 * (left / 100)), 22, 11); c.fill();
      }
      c.fillStyle = isStage2 ? PALETTE.ink : PALETTE.paper; c.font = '900 12px sans-serif';
      c.fillText(isStage2 ? `二窗加压水量 ${left}%（初轮曾报价 ¥${state.offer1.toLocaleString()}）` : `一窗水量 ${left}%（擦哪露哪，物品已随机旋转）`, 202, 521);
      c.fillStyle = PALETTE.muted; c.font = '13px sans-serif';
      c.fillText(`本盒打捞成本：¥${state.currentCostPaid}`, 202, 558);
    } else if (state.phase === 'OFFER_1' || state.phase === 'OFFER_2') {
      const isStage2 = state.phase === 'OFFER_2';
      const deltaUp = state.offerDelta >= 0;
      const line = !isStage2 ? hint.dealer1 : deltaUp ? hint.dealer2Up : hint.dealer2Down;

      this.drawCard(24, 458, 357, 100, PALETTE.paper);
      c.fillStyle = isStage2 ? (deltaUp ? '#15803D' : PALETTE.red) : PALETTE.ink;
      c.font = '900 15px sans-serif';
      c.fillText(
        isStage2
          ? (deltaUp ? `🔥 二窗追价！比刚才暴涨 +¥${state.offerDelta.toLocaleString()}！` : `💀 露馅砍价！比刚才暴跌 -¥${Math.abs(state.offerDelta).toLocaleString()}！`)
          : `【第 1 窗 · ${hint.label}】黑市贩子喊价：`,
        202, 484
      );
      c.fillStyle = '#334155'; c.font = 'bold 13px sans-serif';
      this.drawWrappedText(`“${line}”`, 202, 508, 326, 18);
      c.fillStyle = PALETTE.red; c.font = 'bold 12px sans-serif';
      c.fillText(`成本 ¥${state.currentCostPaid} · 当前报价 ¥${state.dealerOffer.toLocaleString()}`, 202, 548);

      // Left Button: Sell Now
      this.drawCard(24, 572, 172, 114, PALETTE.green);
      c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif';
      c.fillText(isStage2 ? '立刻套现卖掉' : '一窗见好就收', 110, 610);
      c.font = '900 22px sans-serif';
      c.fillText(`+¥${state.dealerOffer.toLocaleString()}`, 110, 642);
      c.font = 'bold 12px sans-serif';
      c.fillText('先凑房租落袋为安', 110, 668);
      this.hitZones.push({ id: 'act:sell', x: 24, y: 572, w: 172, h: 114 });

      // Right Button: Stage 1 -> Open 2nd Window | Stage 2 -> Smash All!
      this.drawCard(209, 572, 172, 114, isStage2 ? PALETTE.red : PALETTE.gold);
      c.fillStyle = isStage2 ? PALETTE.paper : PALETTE.ink; c.font = '900 16px sans-serif';
      c.fillText(isStage2 ? '不卖！一锤全开！' : '不卖！再冲一窗！', 295, 610);
      c.font = '900 18px sans-serif';
      c.fillStyle = isStage2 ? PALETTE.gold : PALETTE.red;
      c.fillText(isStage2 ? '赌十倍神物！' : '追翻倍报价！', 295, 641);
      c.fillStyle = isStage2 ? PALETTE.paper : PALETTE.ink; c.font = 'bold 12px sans-serif';
      c.fillText(isStage2 ? '一锤定生死' : '也可能擦出破绽砍价', 295, 668);
      this.hitZones.push({ id: isStage2 ? 'act:smash' : 'act:window2', x: 209, y: 572, w: 172, h: 114 });
    } else if (state.phase === 'REVEAL' && state.outcome) {
      const out = state.outcome;
      const win = out.netProfit >= 0;
      this.drawCard(24, 458, 357, 148, PALETTE.paper);
      c.fillStyle = win ? '#15803D' : PALETTE.red; c.font = '900 18px sans-serif';
      c.fillText(out.verdictTitle, 202, 488);
      c.fillStyle = PALETTE.ink; c.font = '900 15px sans-serif';
      c.fillText(`真身：【${item.name}】 真实身价 ¥${out.trueValue.toLocaleString()}`, 202, 515);
      c.fillStyle = '#334155'; c.font = '13px sans-serif';
      this.drawWrappedText(out.verdictSub, 202, 541, 325, 19);
      c.fillStyle = win ? '#15803D' : PALETTE.red; c.font = '900 15px sans-serif';
      c.fillText(`本盒净赚：${out.netProfit >= 0 ? '+' : ''}¥${out.netProfit.toLocaleString()}`, 202, 592);

      const dayEnds = state.boxInDay >= GAME_CONFIG.boxesPerDay || (state.cash < BOX_TIERS[0].cost && !state.rageFreeNext);
      this.drawCard(24, 622, 357, 68, dayEnds ? PALETTE.red : PALETTE.gold);
      c.fillStyle = dayEnds ? PALETTE.paper : PALETTE.ink; c.font = '900 20px sans-serif';
      c.fillText(dayEnds ? `前往第 ${state.day} 天收租结算 →` : '捞今日第 2 个盲盒 →', 202, 663);
      this.hitZones.push({ id: 'act:next', x: 24, y: 622, w: 357, h: 68 });
    }
  }

  private drawDaySettle(state: GameState): void {
    const c = this.ctx;
    const pass = state.cash >= state.rentDue;
    this.drawCard(24, 170, 357, 360, PALETTE.paper);
    c.textAlign = 'center';
    c.fillStyle = pass ? '#15803D' : PALETTE.red;
    c.font = '900 24px sans-serif';
    c.fillText(pass ? `第 ${state.day} 天收租：顺利过关！` : `第 ${state.day} 天收租：交不起房租！`, 202, 230);

    this.drawCard(52, 260, 301, 152, pass ? '#F0FDF4' : '#FEF2F2', PALETTE.ink, 14);
    c.fillStyle = '#475569'; c.font = 'bold 14px sans-serif';
    c.fillText(`当前持有现金：¥${state.cash.toLocaleString()}`, 202, 304);
    c.fillStyle = PALETTE.red; c.font = '900 18px sans-serif';
    c.fillText(`需扣除今日房租：-¥${state.rentDue.toLocaleString()}`, 202, 344);
    c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif';
    c.fillText(
      pass
        ? `剩余结转：¥${Math.max(GAME_CONFIG.dailyAllowanceFloor, state.cash - state.rentDue).toLocaleString()}`
        : `资金缺口：-¥${(state.rentDue - state.cash).toLocaleString()}`,
      202, 386
    );

    c.fillStyle = '#334155'; c.font = 'bold 14px sans-serif';
    c.fillText(pass ? '房东收完钱气冲冲走了，明天租金继续翻倍！' : '房东没收了你所有船具，把你踹回了破红澡盆…', 202, 466);

    this.drawCard(24, 560, 357, 74, pass ? PALETTE.gold : PALETTE.red);
    c.fillStyle = pass ? PALETTE.ink : PALETTE.paper; c.font = '900 21px sans-serif';
    c.fillText(pass ? `交租！闯进第 ${state.day + 1} 天 →` : '接受现实 · 查看毒舌战报 →', 202, 604);
    this.hitZones.push({ id: 'act:settle', x: 24, y: 560, w: 357, h: 74 });
  }

  private drawSummaryPoster(state: GameState): void {
    const c = this.ctx;
    const boat = getCurrentBoat(state.peakCash);
    const { title, comment } = getEndTitle(state.daysSurvived, state.peakCash);
    this.drawCard(24, 142, 357, 392, PALETTE.paper);
    c.textAlign = 'center';
    c.fillStyle = PALETTE.red; c.font = '900 14px sans-serif'; c.fillText('—— 海上收租生存战报 ——', 202, 178);
    c.fillStyle = PALETTE.ink; c.font = '900 23px sans-serif'; c.fillText(title, 202, 218);

    this.drawCard(48, 240, 309, 134, '#FFF7E0', PALETTE.ink, 14);
    c.fillStyle = '#475569'; c.font = 'bold 13px sans-serif'; c.fillText('硬扛收租天数 & 最高身价', 202, 268);
    c.fillStyle = PALETTE.red; c.font = '900 30px sans-serif';
    c.fillText(`活过 ${state.daysSurvived} 天 · ¥${state.peakCash.toLocaleString()}`, 202, 308);
    c.fillStyle = PALETTE.ink; c.font = '900 16px sans-serif'; c.fillText(`最高座驾：${boat.name}`, 202, 344);

    c.fillStyle = '#334155'; c.font = 'bold 14px sans-serif'; this.drawWrappedText(comment, 202, 410, 305, 22);
    c.fillStyle = '#64748B'; c.font = 'bold 13px sans-serif';
    c.fillText(`倒在第 ${state.day} 天（差 ¥${Math.max(0, state.rentDue - state.cash).toLocaleString()} 房租）· 图鉴 ${state.discovered.size}/${ITEMS.length}`, 202, 498);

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
