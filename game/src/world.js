// NOVA HARVEST — the game state and its update rules.
// States: 'title' -> 'playing' <-> 'paused' -> 'over'.
// A catch builds the combo; a missed shard or nova breaks it; a
// mine costs a life (or the shield); every 12 catches the wave
// rises and the sky falls faster.
import {
  WORLD_W, WORLD_H, SHIP, LIVES_START, LIVES_MAX, CATCHES_PER_WAVE,
  SCORE, COMBO, SPAWN, FALL,
} from './config.js';
import { makeRng, pickWeighted, range } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    state: 'title', // title | playing | paused | over
    time: 0,
    score: 0,
    best: 0,
    lives: LIVES_START,
    shield: false,
    wave: 1,
    catches: 0,
    combo: 0,
    mult: 1,
    shipX: WORLD_W / 2,
    shipTilt: 0,
    spawnTimer: 0.6,
    items: [], // {kind, x, y, vy, r, spin, drift}
    particles: [], // {x, y, vx, vy, life, maxLife, size, color}
    flashes: [], // floating score popups {x, y, text, color, life}
    shake: 0,
    hurtFlash: 0,
    waveBanner: 0, // seconds left showing the "WAVE N" banner
    newBest: false,
    stars: [], // background starfield {x, y, layer, size}
    startedAt: 0,
  };
  for (let i = 0; i < 110; i += 1) {
    world.stars.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      layer: 1 + Math.floor(rng() * 3),
      size: 0.6 + rng() * 1.6,
    });
  }
  return world;
}

export function startRun(world, seed) {
  world.rng = makeRng(seed);
  world.state = 'playing';
  world.time = 0;
  world.score = 0;
  world.lives = LIVES_START;
  world.shield = false;
  world.wave = 1;
  world.catches = 0;
  world.combo = 0;
  world.mult = 1;
  world.shipX = WORLD_W / 2;
  world.shipTilt = 0;
  world.spawnTimer = 0.7;
  world.items = [];
  world.particles = [];
  world.flashes = [];
  world.shake = 0;
  world.hurtFlash = 0;
  world.waveBanner = 2.2;
  world.newBest = false;
  world.startedAt = world.time;
}

function fallSpeed(world, base) {
  const waveBoost = 1 + FALL.perWave * (world.wave - 1);
  return base * waveBoost * (1 + range(world.rng, -FALL.jitter, FALL.jitter));
}

function spawnItem(world) {
  const kind = pickWeighted(world.rng, SPAWN.weights);
  const base = kind === 'shard' ? FALL.shardBase
    : kind === 'nova' ? FALL.novaBase
    : kind === 'mine' ? FALL.mineBase : FALL.shieldBase;
  // Novas are the risk play: they often fall in a mine's shadow.
  let x = 30 + world.rng() * (WORLD_W - 60);
  if (kind === 'nova' && world.rng() < 0.5) {
    const mine = world.items.find((it) => it.kind === 'mine');
    if (mine) x = Math.max(30, Math.min(WORLD_W - 30, mine.x + range(world.rng, -70, 70)));
  }
  world.items.push({
    kind,
    x,
    y: -24,
    vy: fallSpeed(world, base),
    r: kind === 'nova' ? 15 : kind === 'mine' ? 16 : kind === 'shield' ? 14 : 11,
    spin: range(world.rng, -1.6, 1.6),
    angle: world.rng() * Math.PI * 2,
    drift: range(world.rng, -24, 24),
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const v = speed * (0.35 + world.rng() * 0.65);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 40,
      life: 0.45 + world.rng() * 0.4,
      maxLife: 0.85,
      size: 2 + world.rng() * 3.5,
      color,
    });
  }
}

function addFlash(world, x, y, text, color) {
  world.flashes.push({ x, y, text, color, life: 0.9 });
}

function breakCombo(world) {
  world.combo = 0;
  world.mult = 1;
}

function onCatch(world, item, audio) {
  world.catches += 1;
  if (item.kind === 'shield') {
    world.shield = true;
    addFlash(world, item.x, item.y - 10, 'SHIELD UP', '#5dff8f');
    burst(world, item.x, item.y, '#5dff8f', 16, 160);
    audio.shield();
    return;
  }
  world.combo += 1;
  world.mult = Math.min(COMBO.maxMult, 1 + Math.floor(world.combo / COMBO.perStep));
  const gained = SCORE[item.kind] * world.mult;
  world.score += gained;
  const color = item.kind === 'nova' ? '#ffc93a' : '#3ae2ff';
  addFlash(world, item.x, item.y - 10, `+${gained}`, color);
  burst(world, item.x, item.y, color, item.kind === 'nova' ? 22 : 12, item.kind === 'nova' ? 240 : 170);
  if (item.kind === 'nova') audio.nova(world.combo);
  else audio.catch(world.combo);
  if (world.catches % CATCHES_PER_WAVE === 0) {
    world.wave += 1;
    world.waveBanner = 2.0;
    audio.waveUp();
  }
}

function onMineHit(world, item, audio) {
  burst(world, item.x, item.y, '#ff4d6d', 30, 300);
  world.shake = 14;
  world.hurtFlash = 0.45;
  if (world.shield) {
    world.shield = false;
    addFlash(world, item.x, item.y - 10, 'SHIELD DOWN', '#5dff8f');
    audio.shieldBreak();
    return;
  }
  world.lives -= 1;
  breakCombo(world);
  addFlash(world, item.x, item.y - 10, 'HIT!', '#ff4d6d');
  audio.explosion();
  if (world.lives <= 0) {
    world.lives = 0;
    world.state = 'over';
    world.newBest = world.score > world.best;
    if (world.newBest) world.best = world.score;
    audio.gameOver();
  }
}

function moveShip(world, input, dt) {
  const prev = world.shipX;
  if (input.pointerX !== null && input.pointerDown) {
    // Mouse steering: glide toward the pointer, keyboard overrides.
    const target = Math.max(SHIP.w / 2, Math.min(WORLD_W - SHIP.w / 2, input.pointerX));
    world.shipX += (target - world.shipX) * Math.min(1, dt * 18);
  } else if (input.pointerX !== null && !input.left && !input.right) {
    const target = Math.max(SHIP.w / 2, Math.min(WORLD_W - SHIP.w / 2, input.pointerX));
    world.shipX += (target - world.shipX) * Math.min(1, dt * 10);
  }
  if (input.left) world.shipX -= SHIP.speed * dt;
  if (input.right) world.shipX += SHIP.speed * dt;
  world.shipX = Math.max(SHIP.w / 2, Math.min(WORLD_W - SHIP.w / 2, world.shipX));
  world.shipTilt = Math.max(-0.22, Math.min(0.22, (world.shipX - prev) / Math.max(dt, 0.001) / 2600));
}

export function updateWorld(world, input, audio, dt) {
  // Background always drifts, even on the title screen.
  for (const star of world.stars) {
    star.y += star.layer * 9 * dt;
    if (star.y > WORLD_H + 2) {
      star.y = -2;
      star.x = world.rng() * WORLD_W;
    }
  }
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.flashes) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  world.flashes = world.flashes.filter((f) => f.life > 0);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 34);
  if (world.hurtFlash > 0) world.hurtFlash = Math.max(0, world.hurtFlash - dt);
  if (world.waveBanner > 0) world.waveBanner = Math.max(0, world.waveBanner - dt);

  if (world.state === 'title') {
    // A gentle attract mode: shards drift down behind the title.
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = 0.55;
      spawnItem(world);
      world.items = world.items.filter((it) => it.kind !== 'mine');
    }
    for (const it of world.items) {
      it.y += it.vy * 0.55 * dt;
      it.angle += it.spin * dt;
    }
    world.items = world.items.filter((it) => it.y < WORLD_H + 30);
    return;
  }
  if (world.state !== 'playing') return;

  world.time += dt;
  moveShip(world, input, dt);

  const interval = Math.max(
    SPAWN.minInterval,
    SPAWN.startInterval - SPAWN.intervalPerWave * (world.wave - 1),
  );
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    world.spawnTimer = interval * (0.75 + world.rng() * 0.5);
    spawnItem(world);
  }

  const deckY = SHIP.y;
  for (const item of world.items) {
    item.y += item.vy * dt;
    item.x += item.drift * dt;
    item.angle += item.spin * dt;
    if (item.x < 18 || item.x > WORLD_W - 18) item.drift *= -1;
  }

  const kept = [];
  for (const item of world.items) {
    const caught = Math.abs(item.x - world.shipX) < SHIP.catchHalf
      && item.y > deckY - SHIP.catchTop
      && item.y < deckY + 30;
    if (caught) {
      if (item.kind === 'mine') onMineHit(world, item, audio);
      else onCatch(world, item, audio);
      if (world.state !== 'playing') break;
      continue;
    }
    if (item.y > WORLD_H + 30) {
      // A shard or nova that hits the floor breaks the combo.
      if (item.kind === 'shard' || item.kind === 'nova') breakCombo(world);
      continue;
    }
    kept.push(item);
  }
  world.items = kept;
}
