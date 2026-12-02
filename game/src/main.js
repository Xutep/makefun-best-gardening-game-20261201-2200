// Sunny Patch Garden: boot, the fixed-step loop, and the ?shot= scenes used
// for screenshots. The canvas is scaled to fit the window while keeping the
// 1280x720 field's aspect; input coordinates are scaled back into the field.
import { FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { GardenWorld, SCREEN_PLAY } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot');
const world = new GardenWorld(seed);

let viewScale = 1;
let viewX = 0;
let viewY = 0;

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w;
  canvas.height = h;
  viewScale = Math.min(w / FIELD.width, h / FIELD.height);
  viewX = (w - FIELD.width * viewScale) / 2;
  viewY = (h - FIELD.height * viewScale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toField(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left - viewX) / viewScale,
    y: (clientY - rect.top - viewY) / viewScale,
  };
}

const input = createInput(world, canvas, toField);

if (shot) {
  stageShot(shot, world);
  // Keep the shot frame still: the autopilot already played the game.
  input.mouseX = 560;
  input.mouseY = 300;
} else {
  world.screen = 'title';
}

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    world.step(STEP);
    acc -= STEP;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#11141b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewX, viewY);
  render(ctx, world, input, world.time);
  if (world.screen === SCREEN_PLAY && status) {
    status.textContent = `Day ${world.day}, ${world.season.name}. ${world.coins} coins, earned ${world.earned}.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Surface any error on the page itself so a playtest can see it.
window.addEventListener('error', (event) => {
  const el = document.createElement('pre');
  el.style.cssText = 'position:fixed;left:8px;bottom:8px;background:#7f1d1d;color:#fff;padding:8px;z-index:99;font:12px monospace';
  el.textContent = 'JS error: ' + event.message;
  document.body.appendChild(el);
});
