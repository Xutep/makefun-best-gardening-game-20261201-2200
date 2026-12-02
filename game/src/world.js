// Sunny Patch Garden: the whole game state and its rules. A plot holds at most
// one crop; a crop grows one stage per day it was watered, and is ready to
// harvest at its final stage. Weeds choke a plot until shovelled out. The
// season is 28 days (4 seasons x 7 days); at its end the garden is scored.
import { CROPS, FIELD, GARDEN, GOAL_COINS, MAX_WEEDS, SEASONS, SEASON_DAYS, START_COINS, WEED_CHANCE, YEAR_DAYS } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DAY = 'day';
export const SCREEN_END = 'end';

export const EVENT_NONE = 0;
export const EVENT_DAY = 1;
export const EVENT_END = 2;

export const CROP_KEYS = Object.keys(CROPS);

/** Growth stages a crop passes through: 0 seed, 1 sprout, 2 growing, 3 ready. */
export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_READY = 3;

function emptyPlot() {
  return { crop: null, stage: STAGE_SEED, growth: 0, watered: false, weed: false };
}

export class GardenWorld {
  constructor(seed = 1) {
    this.seed = seed;
    this.random = createRandom(seed);
    this.reset();
  }

  reset() {
    this.random = createRandom(this.seed);
    this.plots = [];
    for (let i = 0; i < GARDEN.cols * GARDEN.rows; i += 1) this.plots.push(emptyPlot());
    this.coins = START_COINS;
    this.earned = 0;
    this.day = 1;
    this.harvest = { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 };
    this.seeds = { lettuce: 4, carrot: 3, tomato: 2, pumpkin: 1 };
    this.tool = 'seeds-lettuce';
    this.screen = SCREEN_TITLE;
    this.harvestedToday = 0;
    this.plantedToday = 0;
    this.message = '';
    this.messageUntil = 0;
    this.time = 0;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem('sunny-patch-garden.best') || 0) || 0;
    } catch {
      this.best = 0;
    }
  }

  get seasonIndex() {
    return Math.min(SEASONS.length - 1, Math.floor((this.day - 1) / SEASON_DAYS));
  }

  get season() {
    return SEASONS[this.seasonIndex];
  }

  get dayInSeason() {
    return ((this.day - 1) % SEASON_DAYS) + 1;
  }

  get seasonOver() {
    return this.day > YEAR_DAYS;
  }

  get stars() {
    if (this.earned >= GOAL_COINS) return 3;
    if (this.earned >= Math.floor(GOAL_COINS * 0.6)) return 2;
    if (this.earned >= Math.floor(GOAL_COINS * 0.3)) return 1;
    return 0;
  }

  plotAt(col, row) {
    if (col < 0 || row < 0 || col >= GARDEN.cols || row >= GARDEN.rows) return null;
    return this.plots[row * GARDEN.cols + col];
  }

  plotRect(col, row) {
    return {
      x: GARDEN.x + col * (GARDEN.plot + GARDEN.gap),
      y: GARDEN.y + row * (GARDEN.plot + GARDEN.gap),
      w: GARDEN.plot,
      h: GARDEN.plot,
    };
  }

  /** Which plot (if any) the point (x, y) in field coordinates falls on. */
  plotHit(x, y) {
    for (let row = 0; row < GARDEN.rows; row += 1) {
      for (let col = 0; col < GARDEN.cols; col += 1) {
        const r = this.plotRect(col, row);
        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row, plot: this.plots[row * GARDEN.cols + col] };
      }
    }
    return null;
  }

  say(text) {
    this.message = text;
    this.messageUntil = this.time + 2.5;
  }

  /** Apply the selected tool to a plot. Returns true when something happened. */
  useTool(col, row) {
    const plot = this.plotAt(col, row);
    if (!plot || this.screen !== SCREEN_PLAY) return false;
    const tool = this.tool;
    if (tool === 'can') {
      if (plot.crop === null) { this.say('Nothing planted here yet — sow a seed first.'); return false; }
      if (plot.watered) { this.say('Already watered today.'); return false; }
      plot.watered = true;
      return true;
    }
    if (tool === 'basket') {
      if (plot.crop === null || plot.stage !== STAGE_READY) { this.say('Nothing ripe to harvest here yet.'); return false; }
      this.harvest[plot.crop] += 1;
      this.harvestedToday += 1;
      this.say(`Harvested a ${CROPS[plot.crop].name}! Sell it from the basket.`);
      this.plots[row * GARDEN.cols + col] = emptyPlot();
      return true;
    }
    if (tool === 'shovel') {
      if (plot.weed) { plot.weed = false; this.say('Weed cleared!'); return true; }
      if (plot.crop !== null) {
        this.plots[row * GARDEN.cols + col] = emptyPlot();
        this.say('Crop dug up.');
        return true;
      }
      this.say('Nothing to dig here.');
      return false;
    }
    // A seed tool: 'seeds-<crop>'.
    const crop = tool.slice('seeds-'.length);
    if (!CROPS[crop]) return false;
    if (plot.crop !== null) { this.say('This bed is already planted.'); return false; }
    if (plot.weed) { this.say('Clear the weed with the shovel first.'); return false; }
    if (this.seeds[crop] <= 0) { this.say(`No ${CROPS[crop].name} seeds left — buy more at the shop. (Seeds cost coins.)`); return false; }
    this.seeds[crop] -= 1;
    plot.crop = crop;
    plot.stage = STAGE_SEED;
    plot.watered = false;
    this.plantedToday += 1;
    return true;
  }

  /** Buy one seed packet of a crop with coins. */
  buySeed(crop) {
    const def = CROPS[crop];
    if (!def) return false;
    if (this.coins < def.seedCost) { this.say(`Not enough coins for ${def.name} seeds (${def.seedCost}c).`); return false; }
    this.coins -= def.seedCost;
    this.seeds[crop] += 1;
    return true;
  }

  /** Sell everything in the harvest basket for coins. */
  sellHarvest() {
    let total = 0;
    let count = 0;
    for (const key of CROP_KEYS) {
      total += this.harvest[key] * CROPS[key].sell;
      count += this.harvest[key];
      this.harvest[key] = 0;
    }
    if (count === 0) { this.say('Basket is empty — harvest something first.'); return 0; }
    this.coins += total;
    this.earned += total;
    this.say(`Sold ${count} crops for ${total} coins!`);
    return total;
  }

  /** End the day: watered crops grow a stage, weeds may sprout, water dries. */
  endDay() {
    if (this.screen !== SCREEN_PLAY && this.screen !== SCREEN_DAY) return EVENT_NONE;
    for (const plot of this.plots) {
      if (plot.crop !== null && plot.watered && !plot.weed) {
        // One watered day = one growth point; the stage follows growDays.
        plot.growth += 1;
        const need = CROPS[plot.crop].growDays;
        plot.stage = plot.growth >= need ? STAGE_READY : plot.growth === 1 ? STAGE_SPROUT : STAGE_GROWING;
      }
      plot.watered = false;
    }
    // Weeds sprout on random plots that hold no ready crop.
    let weeds = this.plots.filter((p) => p.weed).length;
    for (const plot of this.plots) {
      if (weeds >= MAX_WEEDS) break;
      if (!plot.weed && plot.stage !== STAGE_READY && this.random() < WEED_CHANCE) {
        plot.weed = true;
        weeds += 1;
      }
    }
    this.day += 1;
    this.harvestedToday = 0;
    this.plantedToday = 0;
    if (this.seasonOver) {
      this.screen = SCREEN_END;
      if (this.earned > this.best) {
        this.best = this.earned;
        try {
          window.localStorage.setItem('sunny-patch-garden.best', String(this.best));
        } catch {
          // Storage unavailable: best is kept for this visit only.
        }
      }
      return EVENT_END;
    }
    this.screen = SCREEN_DAY;
    return EVENT_DAY;
  }

  startGame() {
    this.screen = SCREEN_PLAY;
  }

  backToPlay() {
    if (this.screen === SCREEN_DAY) this.screen = SCREEN_PLAY;
  }

  /** Advance the clock; used for message expiry and idle animation. */
  step(dt) {
    this.time += dt;
  }
}
