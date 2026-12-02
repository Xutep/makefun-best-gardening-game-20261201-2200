// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the
// real rules forward from a fresh world for a fixed number of days, steered by
// a simple autopilot (sow a mixed garden, water everything, harvest what is
// ripe, sell at day's end), so each frame is what a real game looks like and
// the same seed always gives the same frame.
import { CROP_KEYS, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_DAYS = 3;
const PLAY_DAYS = 6;
const HARVEST_DAYS = 9;
const END_DAYS = 28;

/** Sow a mixed garden: cheap fast crops in front, slow valuable ones behind. */
function sowMixed(world) {
  const plan = ['lettuce', 'carrot', 'lettuce', 'tomato', 'pumpkin', 'carrot'];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const crop = plan[(row + col) % plan.length];
      if (world.seeds[crop] <= 0) world.buySeed(crop);
      world.tool = `seeds-${crop}`;
      world.useTool(col, row);
    }
  }
}

/** Play one full day: harvest what is ripe, sell it, re-sow empty beds so the
 * garden stays full, then water everything. The sell comes before the re-sow
 * on purpose: the coins from today's harvest buy tomorrow's seeds. */
function playDay(world, opts = {}) {
  const doHarvest = opts.harvest !== false;
  const doSell = opts.sell !== false;
  if (doHarvest) {
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        const plot = world.plotAt(col, row);
        if (!plot) continue;
        if (plot.weed) {
          world.tool = 'shovel';
          world.useTool(col, row);
        }
        if (plot.crop !== null && plot.stage === 3) {
          world.tool = 'basket';
          world.useTool(col, row);
        }
      }
    }
  }
  if (doSell) world.sellHarvest();
  // Re-sow empty beds so the garden stays full at several growth stages.
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const plot = world.plotAt(col, row);
      if (plot && plot.crop === null && !plot.weed) {
        const crop = CROP_KEYS[(row * 6 + col) % CROP_KEYS.length];
        if (world.seeds[crop] <= 0) world.buySeed(crop);
        world.tool = `seeds-${crop}`;
        world.useTool(col, row);
      }
    }
  }
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const plot = world.plotAt(col, row);
      if (plot && plot.crop !== null && !plot.watered) {
        world.tool = 'can';
        world.useTool(col, row);
      }
    }
  }
}

/**
 * Set `world` to the named scene (start, play, harvest or end; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  world.startGame();
  if (name !== 'play' && name !== 'harvest' && name !== 'end') {
    sowMixed(world);
    // Water the planted beds so the start frame already shows wet soil.
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        if (world.plotAt(col, row).crop !== null) {
          world.tool = 'can';
          world.useTool(col, row);
        }
      }
    }
    world.tool = 'can';
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  const days = name === 'end' ? END_DAYS : name === 'harvest' ? HARVEST_DAYS : PLAY_DAYS;
  sowMixed(world);
  for (let day = 0; day < days; day += 1) {
    const last = day === days - 1;
    // On the last day the play frame leaves ripe crops standing, while the
    // harvest frame gathers them into the basket without selling.
    playDay(world, {
      harvest: !(last && name === 'play'),
      sell: !(last && name === 'harvest'),
    });
    const event = world.endDay();
    if (event === 2) break;
    world.backToPlay();
  }
  if (name === 'end') {
    world.screen = SCREEN_END;
    return { screen: SCREEN_END };
  }
  // Fresh growth for the frame: water everything once more, leave the
  // watering can in hand over a ripe bed so the shot shows it.
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const plot = world.plotAt(col, row);
      if (plot && plot.crop !== null && !plot.watered) {
        world.tool = 'can';
        world.useTool(col, row);
      }
    }
  }
  world.tool = 'can';
  world.screen = SCREEN_PLAY;
  return { screen: SCREEN_PLAY };
}
