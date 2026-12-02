// NOVA HARVEST — boot and frame loop. Fits the 960x640 stage to
// the window, steps the world on a clamped delta, and owns the
// state transitions (title -> playing -> paused -> over -> playing).
import { WORLD_W, WORLD_H } from './config.js';
import { createWorld, startRun, updateWorld } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const BEST_KEY = 'nova-harvest-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private mode or no storage: best score just lives for the run.
  }
}

const seed = (Date.now() % 2147483647) || 7;
const world = createWorld(seed);
world.best = loadBest();

const params = new URLSearchParams(window.location.search);
const staged = applyShot(world, params);

function fitStage() {
  const pad = 16;
  const availW = window.innerWidth - pad * 2;
  const availH = window.innerHeight - pad * 2 - 28;
  const scale = Math.min(availW / WORLD_W, availH / WORLD_H, 1.35);
  canvas.style.width = `${Math.floor(WORLD_W * scale)}px`;
  canvas.style.height = `${Math.floor(WORLD_H * scale)}px`;
}
window.addEventListener('resize', fitStage);
fitStage();

function beginRun() {
  audio.unlock();
  const fresh = (Date.now() % 2147483647) || 7;
  startRun(world, fresh);
  world.best = Math.max(world.best, loadBest());
  input.clearPresses();
}

// A handle for automated play-testing: the page's own state,
// readable from outside without touching the game.
window.__nova = {
  world,
  beginRun,
  version: '1.0.0',
};

let last = performance.now();
let rafTime = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  rafTime += dt;

  if (input.consume('KeyP') || input.consume('Escape')) {
    if (world.state === 'playing') world.state = 'paused';
    else if (world.state === 'paused') world.state = 'playing';
  }
  if (input.consume('KeyR')) {
    if (world.state !== 'title') beginRun();
  }
  if (input.consume('Enter') || input.consume('Space') || input.consume('Pointer')) {
    audio.unlock();
    if (world.state === 'title' || world.state === 'over') beginRun();
  }
  if (world.state === 'over' && world.newBest) saveBest(world.best);
  if (world.state === 'playing' && world.score > world.best) {
    world.best = world.score;
  }

  updateWorld(world, input, audio, staged ? 0 : dt);
  // In a staged screenshot frame the world is frozen mid-pose.
  render(ctx, world, rafTime);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
