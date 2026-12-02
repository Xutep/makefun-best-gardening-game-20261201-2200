// Sunny Patch Garden: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Garden beds: 6 columns x 4 rows of plots. */
export const GARDEN = { cols: 6, rows: 4, x: 224, y: 84, plot: 128, gap: 12 };

/** Shared layout rectangles (field coordinates) used by input and render. */
export const UI = {
  topBar: { x: 0, y: 0, w: 1280, h: 70 },
  toolbar: { x: 12, y: 84, w: 188, rowH: 62 },
  rightPanel: { x: 1064, y: 84, w: 204, h: 548 },
  sellButton: { x: 1080, y: 296, w: 172, h: 44 },
  endDayButton: { x: 1080, y: 560, w: 172, h: 52 },
  bigButton: { x: 510, y: 560, w: 260, h: 60 },
  dayButton: { x: 510, y: 520, w: 260, h: 60 },
  bottomBar: { x: 0, y: 648, w: 1280, h: 72 },
};

/** Tools the player picks from the toolbar (keys 1-6). */
export const TOOLS = ['seeds-lettuce', 'seeds-carrot', 'seeds-tomato', 'seeds-pumpkin', 'can', 'basket', 'shovel'];

/**
 * Crops: seedCost in coins, growDays (watered days to reach ready), sell price,
 * and the colour of each growth stage. A crop only grows on a day it was watered.
 */
export const CROPS = {
  lettuce: { name: 'Lettuce', seedCost: 2, growDays: 2, sell: 6, sprout: '#7ed957', mid: '#4caf50', ready: '#d4e157', emoji: '🥬' },
  carrot: { name: 'Carrot', seedCost: 3, growDays: 3, sell: 10, sprout: '#66bb6a', mid: '#43a047', ready: '#ff8f00', emoji: '🥕' },
  tomato: { name: 'Tomato', seedCost: 5, growDays: 4, sell: 18, sprout: '#558b2f', mid: '#33691e', ready: '#e53935', emoji: '🍅' },
  pumpkin: { name: 'Pumpkin', seedCost: 8, growDays: 5, sell: 30, sprout: '#689f38', mid: '#558b2f', ready: '#fb8c00', emoji: '🎃' },
};

/** Days per season; the year is 4 seasons x 7 days = 28 days. */
export const SEASON_DAYS = 7;
export const SEASONS = [
  { name: 'Spring', color: '#81c784', sky: '#bfe8ff' },
  { name: 'Summer', color: '#ffb74d', sky: '#bfe3ff' },
  { name: 'Autumn', color: '#ff8a65', sky: '#ffe0b2' },
  { name: 'Winter', color: '#90caf9', sky: '#dfe9f5' },
];
export const YEAR_DAYS = SEASON_DAYS * SEASONS.length;

/** Coins the player starts with, and the goal for a 3-star season. */
export const START_COINS = 30;
export const GOAL_COINS = 150;

/** Chance a random empty-ish plot grows a weed when a day ends. */
export const WEED_CHANCE = 0.16;

/** How many plots a weed can appear on at most. */
export const MAX_WEEDS = 5;

export const PALETTE = {
  sky: '#bfe8ff',
  grass: '#7ec850',
  grassDark: '#6db544',
  soil: '#8d5a2b',
  soilWet: '#6b4423',
  soilDry: '#a06a35',
  plotEdge: '#5d3a1a',
  fence: '#a9803e',
  panel: '#fff8e7',
  panelEdge: '#d7c9a3',
  text: '#3e2f1c',
  muted: '#8a7a5f',
  accent: '#2e7d32',
  gold: '#f2c94c',
  water: '#29b6f6',
  danger: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best season result is kept between visits (this browser only). */
export const BEST_KEY = 'sunny-patch-garden.best';
