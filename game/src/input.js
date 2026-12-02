// Keyboard and mouse: clicks apply the selected tool to a garden plot, keys
// pick tools, Space ends the day, Enter starts. Coordinates arrive already
// scaled into the 1280x720 field by main.js.
import { FIELD, TOOLS, UI } from './config.js';
import { SCREEN_DAY, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function inside(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function createInput(world, canvas, toField) {
  const input = {
    mouseX: FIELD.width / 2,
    mouseY: FIELD.height / 2,
    mouseDown: false,
    hoverPlot: null,
  };

  function updateHover(clientX, clientY) {
    const p = toField(clientX, clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.hoverPlot = world.plotHit(p.x, p.y);
  }

  canvas.addEventListener('pointermove', (event) => updateHover(event.clientX, event.clientY));
  canvas.addEventListener('pointerdown', (event) => {
    updateHover(event.clientX, event.clientY);
    input.mouseDown = true;
    handleClick();
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });

  function handleClick() {
    const { mouseX, mouseY } = input;
    if (world.screen === SCREEN_TITLE) {
      if (inside(mouseX, mouseY, UI.bigButton)) world.startGame();
      return;
    }
    if (world.screen === SCREEN_END) {
      if (inside(mouseX, mouseY, UI.bigButton)) {
        world.reset();
        world.startGame();
      }
      return;
    }
    if (world.screen === SCREEN_DAY) {
      if (inside(mouseX, mouseY, UI.dayButton)) world.backToPlay();
      return;
    }
    // Play screen: toolbar clicks first (left column), then the Sell and End
    // Day buttons (right panel), then the garden plots.
    if (mouseX >= UI.toolbar.x && mouseX < UI.toolbar.x + UI.toolbar.w) {
      const index = Math.floor((mouseY - UI.toolbar.y) / UI.toolbar.rowH);
      if (index >= 0 && index < TOOLS.length && mouseY >= UI.toolbar.y && mouseY < UI.toolbar.y + TOOLS.length * UI.toolbar.rowH) {
        // Right half of a seed row buys one seed of that crop; elsewhere picks the tool.
        if (index < 4 && mouseX > UI.toolbar.x + 138) {
          world.buySeed(TOOLS[index].slice('seeds-'.length));
          return;
        }
        world.tool = TOOLS[index];
        return;
      }
    }
    if (inside(mouseX, mouseY, UI.sellButton)) {
      world.sellHarvest();
      return;
    }
    if (inside(mouseX, mouseY, UI.endDayButton)) {
      world.endDay();
      return;
    }
    const hit = world.plotHit(mouseX, mouseY);
    if (hit) world.useTool(hit.col, hit.row);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'enter') {
      if (world.screen === SCREEN_TITLE) world.startGame();
      else if (world.screen === SCREEN_DAY) world.backToPlay();
      else if (world.screen === SCREEN_END) { world.reset(); world.startGame(); }
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      if (world.screen === SCREEN_PLAY) world.endDay();
      else if (world.screen === SCREEN_DAY) world.backToPlay();
      return;
    }
    const toolIndex = ['1', '2', '3', '4', '5', '6', '7'].indexOf(key);
    if (toolIndex >= 0 && world.screen === SCREEN_PLAY) {
      world.tool = TOOLS[toolIndex];
    }
  });

  return input;
}
