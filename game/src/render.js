// Sunny Patch Garden: all canvas drawing. One fixed 1280x720 field, scaled to
// the window. The HUD is drawn on the canvas so screenshots show the whole
// game: the season calendar, the seed and harvest inventories, and the tool
// in hand (the watering can follows the mouse when it is selected).
import { CROPS, FIELD, GARDEN, GOAL_COINS, PALETTE, FONT, SEASONS, SEASON_DAYS, TOOLS, UI, YEAR_DAYS } from './config.js';
import { CROP_KEYS, SCREEN_DAY, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, STAGE_GROWING, STAGE_READY, STAGE_SEED, STAGE_SPROUT } from './world.js';

export { SCREEN_DAY, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE };

const TOOL_LABEL = {
  'seeds-lettuce': 'Lettuce seeds',
  'seeds-carrot': 'Carrot seeds',
  'seeds-tomato': 'Tomato seeds',
  'seeds-pumpkin': 'Pumpkin seeds',
  can: 'Watering can',
  basket: 'Harvest basket',
  shovel: 'Shovel',
};
const TOOL_EMOJI = {
  'seeds-lettuce': '🥬',
  'seeds-carrot': '🥕',
  'seeds-tomato': '🍅',
  'seeds-pumpkin': '🎃',
  can: '🚿',
  basket: '🧺',
  shovel: '⛏️',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawCrop(ctx, crop, stage, cx, cy, scale, time) {
  const def = CROPS[crop];
  if (stage === STAGE_SEED) {
    ctx.fillStyle = '#5d4037';
    for (const [dx, dy] of [[-12, 4], [0, -4], [12, 5], [-4, 10], [8, -10]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * scale, cy + dy * scale, 3.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Leaves: sprout has two, growing has a bush, ready adds fruit.
  const leaf = stage === STAGE_SPROUT ? def.sprout : def.mid;
  const sway = Math.sin(time * 2 + cx) * 2 * scale;
  ctx.fillStyle = leaf;
  const leaves = stage === STAGE_SPROUT ? 2 : 5;
  for (let i = 0; i < leaves; i += 1) {
    const angle = (-Math.PI / 2) + (i - (leaves - 1) / 2) * 0.55;
    const len = (stage === STAGE_SPROUT ? 16 : 30) * scale;
    const lx = cx + Math.cos(angle) * len * 0.7 + sway;
    const ly = cy - 6 * scale + Math.sin(angle) * len * 0.7;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 9 * scale, 16 * scale, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === STAGE_READY) {
    ctx.fillStyle = def.ready;
    const fruits = crop === 'pumpkin' ? [[0, -2, 20]] : crop === 'tomato' ? [[-14, -8, 9], [10, -14, 9], [0, 2, 9]] : crop === 'carrot' ? [[0, 8, 10]] : [[-10, -6, 8], [10, -6, 8]];
    for (const [dx, dy, r] of fruits) {
      ctx.beginPath();
      ctx.arc(cx + dx * scale, cy + dy * scale, r * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx + dx * scale - r * 0.3, cy + dy * scale - r * 0.3, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.ready;
    }
  }
}

function drawWeed(ctx, cx, cy, scale, time) {
  ctx.strokeStyle = '#33691e';
  ctx.lineWidth = 4 * scale;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i += 1) {
    const sway = Math.sin(time * 3 + i) * 3 * scale;
    ctx.beginPath();
    ctx.moveTo(cx + i * 8 * scale, cy + 14 * scale);
    ctx.quadraticCurveTo(cx + i * 10 * scale + sway, cy - 6 * scale, cx + i * 12 * scale + sway, cy - 22 * scale);
    ctx.stroke();
  }
  text(ctx, 'weed!', cx, cy - 34 * scale, 13 * scale, '#33691e', 'center', '700');
}

function drawPlot(ctx, world, col, row, hover, time) {
  const r = world.plotRect(col, row);
  const plot = world.plotAt(col, row);
  const ready = plot.crop !== null && plot.stage === STAGE_READY;
  // Soil.
  ctx.fillStyle = plot.watered ? PALETTE.soilWet : PALETTE.soilDry;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = ready ? PALETTE.gold : PALETTE.plotEdge;
  ctx.lineWidth = ready ? 4 : 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + 8;
  if (plot.weed) drawWeed(ctx, cx, cy, 1, time);
  if (plot.crop !== null) drawCrop(ctx, plot.crop, plot.stage, cx, cy, ready ? 1.2 : 1, time);
  if (plot.watered) {
    ctx.fillStyle = PALETTE.water;
    for (const [dx, dy] of [[-30, -34], [26, -40], [0, 34]]) {
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2 + dx, r.y + r.h / 2 + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (ready) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    ctx.fillStyle = `rgba(242,201,76,${0.15 + pulse * 0.15})`;
    roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
    ctx.fill();
    text(ctx, 'READY!', cx, r.y + 16, 14, '#7a5c00', 'center', '800');
  } else if (plot.crop !== null) {
    text(ctx, CROPS[plot.crop].name, cx, r.y + 16, 13, 'rgba(255,248,231,0.9)', 'center', '700');
  }
  if (hover && hover.col === col && hover.row === row) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
  }
}

function drawTopBar(ctx, world) {
  const b = UI.topBar;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(b.x, b.y + b.h - 3, b.w, 3);
  text(ctx, '🌻 Sunny Patch Garden', 16, 36, 26, PALETTE.text, 'left', '800');
  // Season calendar: four seasons, each with its 7 day dots; the current day glows.
  const calX = 430;
  const calW = 460;
  SEASONS.forEach((season, si) => {
    const x = calX + si * (calW / 4);
    const active = si === world.seasonIndex;
    ctx.fillStyle = active ? season.color : '#e8e0cc';
    roundRect(ctx, x, 12, calW / 4 - 8, 46, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = PALETTE.text;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, season.name, x + 10, 28, 13, active ? '#3e2f1c' : '#8a7a5f', 'left', '700');
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const dayNumber = si * SEASON_DAYS + d + 1;
      const dotX = x + 16 + d * 13;
      const passed = dayNumber < world.day;
      const today = dayNumber === world.day;
      ctx.fillStyle = today ? '#fff' : passed ? PALETTE.accent : 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(dotX, 48, today ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
      if (today) {
        ctx.strokeStyle = PALETTE.text;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  });
  // Coins.
  ctx.fillStyle = '#fff3c4';
  roundRect(ctx, 900, 14, 150, 42, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `🪙 ${world.coins}`, 975, 36, 22, '#7a5c00', 'center', '800');
  text(ctx, `Day ${Math.min(world.day, YEAR_DAYS)} / ${YEAR_DAYS}`, 1140, 28, 15, PALETTE.text, 'left', '700');
  text(ctx, `Goal ${GOAL_COINS}c`, 1140, 50, 13, PALETTE.muted, 'left', '600');
}

function drawToolbar(ctx, world) {
  const t = UI.toolbar;
  TOOLS.forEach((tool, i) => {
    const y = t.y + i * t.rowH;
    const selected = world.tool === tool;
    ctx.fillStyle = selected ? '#ffffff' : 'rgba(255,248,231,0.92)';
    roundRect(ctx, t.x, y, t.w, t.rowH - 8, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    text(ctx, TOOL_EMOJI[tool], t.x + 26, y + 27, 26, PALETTE.text, 'center');
    const label = tool.startsWith('seeds-') ? CROPS[tool.slice(6)].name : TOOL_LABEL[tool];
    text(ctx, label, t.x + 48, y + 18, 14, PALETTE.text, 'left', '700');
    if (tool.startsWith('seeds-')) {
      const crop = tool.slice('seeds-'.length);
      const def = CROPS[crop];
      text(ctx, `seeds ${world.seeds[crop]}  ·  ${def.seedCost}c`, t.x + 48, y + 40, 12, PALETTE.muted, 'left', '600');
      ctx.fillStyle = '#e8f5e9';
      roundRect(ctx, t.x + 138, y + 8, 42, 38, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, '+1', t.x + 159, y + 28, 14, PALETTE.accent, 'center', '800');
    } else if (tool === 'can') {
      text(ctx, 'click a crop to water', t.x + 48, y + 40, 12, PALETTE.muted, 'left', '600');
    } else if (tool === 'basket') {
      text(ctx, 'click a ripe crop', t.x + 48, y + 40, 12, PALETTE.muted, 'left', '600');
    } else {
      text(ctx, 'clear weeds & crops', t.x + 48, y + 40, 12, PALETTE.muted, 'left', '600');
    }
  });
  // How-to-play note under the toolbar.
  text(ctx, 'How to play:', t.x, 548, 14, '#ffffff', 'left', '800');
  text(ctx, '1. Sow seeds in a bed', t.x, 570, 13, '#eef7e6', 'left');
  text(ctx, '2. Water them each day', t.x, 590, 13, '#eef7e6', 'left');
  text(ctx, '3. Harvest when READY', t.x, 610, 13, '#eef7e6', 'left');
  text(ctx, '4. Sell, earn 150c in 28 days', t.x, 630, 13, '#eef7e6', 'left');
}

function drawRightPanel(ctx, world) {
  const p = UI.rightPanel;
  ctx.fillStyle = 'rgba(255,248,231,0.95)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🧺 Harvest basket', p.x + 16, p.y + 24, 16, PALETTE.text, 'left', '800');
  let y = p.y + 56;
  for (const key of CROP_KEYS) {
    const def = CROPS[key];
    text(ctx, def.emoji, p.x + 28, y + 12, 22, PALETTE.text, 'center');
    text(ctx, def.name, p.x + 46, y + 12, 14, PALETTE.text, 'left', '700');
    text(ctx, `x ${world.harvest[key]}  ·  ${def.sell}c`, p.x + p.w - 16, y + 12, 13, PALETTE.muted, 'right', '600');
    y += 34;
  }
  const totalValue = CROP_KEYS.reduce((s, k) => s + world.harvest[k] * CROPS[k].sell, 0);
  const basketCount = CROP_KEYS.reduce((s, k) => s + world.harvest[k], 0);
  text(ctx, basketCount === 0 ? 'Basket is empty.' : `Basket value: ${totalValue} coins`, p.x + 16, y + 12, 13, basketCount === 0 ? PALETTE.muted : PALETTE.accent, 'left', '700');
  // Sell button.
  const s = UI.sellButton;
  ctx.fillStyle = basketCount === 0 ? '#cfc8b8' : PALETTE.gold;
  roundRect(ctx, s.x, s.y, s.w, s.h, 10);
  ctx.fill();
  text(ctx, `💰 Sell harvest (${totalValue}c)`, s.x + s.w / 2, s.y + s.h / 2, 15, '#5d4300', 'center', '800');
  // Season + goal.
  const seasonLine = world.seasonOver ? '🌤️ Season over — well done!' : `🌤️ ${world.season.name} — Day ${world.dayInSeason} of ${SEASON_DAYS}`;
  text(ctx, seasonLine, p.x + 16, 392, 14, PALETTE.text, 'left', '700');
  text(ctx, `Earned ${world.earned} / ${GOAL_COINS} coins`, p.x + 16, 418, 13, PALETTE.muted, 'left', '600');
  const frac = Math.min(1, world.earned / GOAL_COINS);
  ctx.fillStyle = '#e8e0cc';
  roundRect(ctx, p.x + 16, 432, p.w - 32, 14, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, p.x + 16, 432, Math.max(14, (p.w - 32) * frac), 14, 7);
  ctx.fill();
  text(ctx, `⭐ Best season: ${world.best}c`, p.x + 16, 470, 13, PALETTE.muted, 'left', '600');
  text(ctx, `🌱 Planted today: ${world.plantedToday}`, p.x + 16, 494, 13, PALETTE.muted, 'left', '600');
  text(ctx, `🧺 Harvested today: ${world.harvestedToday}`, p.x + 16, 516, 13, PALETTE.muted, 'left', '600');
  // End Day button.
  const e = UI.endDayButton;
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  text(ctx, '🌙 End Day (Space)', e.x + e.w / 2, e.y + e.h / 2, 16, '#ffffff', 'center', '800');
}

function drawBottomBar(ctx, world) {
  const b = UI.bottomBar;
  ctx.fillStyle = 'rgba(46,74,32,0.85)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  const msg = world.time < world.messageUntil && world.message ? world.message : 'Tip: watered crops grow one stage each day. Ripe crops glow gold — harvest them with the basket!';
  text(ctx, `💬 ${msg}`, 16, b.y + 24, 15, '#ffffff', 'left', '600');
  text(ctx, 'Click a bed to use the selected tool  ·  Keys 1-7 tools  ·  Space: end day  ·  Enter: start', 16, b.y + 50, 13, '#cfe8c0', 'left', '600');
}

function drawCursorTool(ctx, world, input) {
  if (world.screen !== SCREEN_PLAY) return;
  if (!input) return;
  const { mouseX, mouseY, hoverPlot } = input;
  if (mouseX < GARDEN.x || mouseY < GARDEN.y) return;
  // The tool in hand follows the mouse over the garden.
  ctx.font = '34px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(TOOL_EMOJI[world.tool], mouseX + 18, mouseY - 18);
  if (hoverPlot) {
    const label = world.tool === 'can' ? '💧 water' : world.tool === 'basket' ? 'harvest' : world.tool === 'shovel' ? 'dig' : `sow ${CROPS[world.tool.slice(6)].name}`;
    ctx.font = '700 13px ' + FONT;
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(62,47,28,0.9)';
    roundRect(ctx, mouseX + 8, mouseY + 8, w, 24, 6);
    ctx.fill();
    text(ctx, label, mouseX + 16, mouseY + 21, 13, '#ffffff', 'left', '700');
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,16,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(255,248,231,0.97)';
  roundRect(ctx, 340, 150, 600, 330, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🌻 Sunny Patch Garden', 640, 210, 38, PALETTE.text, 'center', '800');
  text(ctx, 'Grow the best little garden in 28 days.', 640, 258, 18, PALETTE.muted, 'center', '600');
  text(ctx, '🌱 Sow seeds   💧 Water daily   🧺 Harvest ripe crops', 640, 300, 16, PALETTE.text, 'center', '700');
  text(ctx, '💰 Sell the harvest — earn 150 coins for 3 stars!', 640, 330, 16, PALETTE.text, 'center', '700');
  text(ctx, 'Watch out for weeds. Mind the seasons!', 640, 360, 15, PALETTE.muted, 'center', '600');
  if (world.best > 0) text(ctx, `⭐ Best season so far: ${world.best} coins`, 640, 396, 15, PALETTE.accent, 'center', '700');
  const b = UI.bigButton;
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, '▶  Start gardening', b.x + b.w / 2, b.y + b.h / 2, 20, '#ffffff', 'center', '800');
  text(ctx, 'Click the button or press Enter', 640, 648, 14, '#ffffff', 'center', '600');
}

function drawDaySummary(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,16,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(255,248,231,0.97)';
  roundRect(ctx, 390, 140, 500, 330, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, `🌙 Day ${world.day - 1} done!`, 640, 190, 30, PALETTE.text, 'center', '800');
  text(ctx, `${world.season.name} — Day ${world.dayInSeason} of ${SEASON_DAYS} begins`, 640, 232, 16, PALETTE.muted, 'center', '600');
  const planted = world.plots.filter((p) => p.crop !== null).length;
  const ready = world.plots.filter((p) => p.crop !== null && p.stage === STAGE_READY).length;
  const weeds = world.plots.filter((p) => p.weed).length;
  text(ctx, `🌱 ${planted} beds planted  ·  ✨ ${ready} crops ripe  ·  🌿 ${weeds} weeds`, 640, 280, 16, PALETTE.text, 'center', '700');
  text(ctx, `🪙 ${world.coins} coins  ·  earned ${world.earned} / ${GOAL_COINS}`, 640, 316, 16, PALETTE.text, 'center', '700');
  text(ctx, 'Watered crops grew a stage overnight.', 640, 352, 15, PALETTE.muted, 'center', '600');
  text(ctx, 'Dry crops did not grow — water them today!', 640, 378, 15, PALETTE.muted, 'center', '600');
  const b = UI.dayButton;
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, '▶  Start Day ' + world.day, b.x + b.w / 2, b.y + b.h / 2, 20, '#ffffff', 'center', '800');
}

function drawEnd(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,16,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(255,248,231,0.97)';
  roundRect(ctx, 340, 130, 600, 370, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🎉 Season complete!', 640, 185, 34, PALETTE.text, 'center', '800');
  const stars = '★'.repeat(world.stars) + '☆'.repeat(3 - world.stars);
  text(ctx, stars, 640, 240, 44, PALETTE.gold, 'center', '800');
  text(ctx, `You earned ${world.earned} coins in 28 days (goal ${GOAL_COINS}).`, 640, 295, 18, PALETTE.text, 'center', '700');
  text(ctx, `⭐ Best season: ${world.best} coins`, 640, 330, 16, PALETTE.muted, 'center', '600');
  const planted = world.plots.filter((p) => p.crop !== null).length;
  text(ctx, `🌱 ${planted} beds still growing as winter ends.`, 640, 362, 15, PALETTE.muted, 'center', '600');
  text(ctx, world.stars === 3 ? 'A legendary harvest — the garden loves you!' : world.stars === 2 ? 'A fine harvest! One more season could hit 3 stars.' : 'A humble harvest — water daily and plant early next time!', 640, 392, 15, PALETTE.accent, 'center', '700');
  const b = UI.bigButton;
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, '↻  Play again', b.x + b.w / 2, b.y + b.h / 2, 20, '#ffffff', 'center', '800');
}

/** Draw the whole game for this frame. */
export function render(ctx, world, input, time) {
  // Sky and grass, tinted by the season.
  const sky = world.season.sky;
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Sun.
  ctx.fillStyle = '#fff9c4';
  ctx.beginPath();
  ctx.arc(1180, 110, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,249,196,0.35)';
  ctx.beginPath();
  ctx.arc(1180, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  // Grass.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, UI.topBar.h, FIELD.width, FIELD.height - UI.topBar.h);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 40; i += 1) {
    const gx = ((i * 173) % 1280);
    const gy = 90 + ((i * 97) % 540);
    ctx.fillRect(gx, gy, 26, 4);
  }
  // Fence around the garden.
  ctx.fillStyle = PALETTE.fence;
  const fx = GARDEN.x - 14;
  const fy = GARDEN.y - 14;
  const fw = GARDEN.cols * (GARDEN.plot + GARDEN.gap) - GARDEN.gap + 28;
  const fh = GARDEN.rows * (GARDEN.plot + GARDEN.gap) - GARDEN.gap + 28;
  ctx.fillRect(fx, fy, fw, 10);
  ctx.fillRect(fx, fy + fh - 10, fw, 10);
  ctx.fillRect(fx, fy, 10, fh);
  ctx.fillRect(fx + fw - 10, fy, 10, fh);
  drawTopBar(ctx, world);
  drawToolbar(ctx, world);
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      drawPlot(ctx, world, col, row, input ? input.hoverPlot : null, time);
    }
  }
  drawRightPanel(ctx, world);
  drawBottomBar(ctx, world);
  drawCursorTool(ctx, world, input);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_DAY) drawDaySummary(ctx, world);
  else if (world.screen === SCREEN_END) drawEnd(ctx, world);
}
