// Screenshot staging: ?shot=start | ?shot=play | ?shot=combo | ?shot=over
// (with &seed=N) puts the real game into a fixed, readable frame for
// a still — same code path as play, only the starting state is set.
// Nothing here changes how the game plays.
import { startRun } from './world.js';
import { SHIP, WORLD_W } from './config.js';

function seedItems(world, spec) {
  // spec: [{kind, x, y}] — items placed by hand for the frame.
  for (const s of spec) {
    world.items.push({
      kind: s.kind,
      x: s.x,
      y: s.y,
      vy: 150,
      r: 13,
      spin: 0.4,
      angle: 0.7,
      drift: 0,
    });
  }
}

export function applyShot(world, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || '7');
  if (shot === 'start') {
    world.state = 'title';
    world.best = 1250;
    return true;
  }
  if (shot === 'play') {
    startRun(world, seed);
    world.score = 1240;
    world.best = 1250;
    world.wave = 3;
    world.combo = 7;
    world.mult = 2;
    world.catches = 26;
    world.shipX = WORLD_W / 2 - 40;
    world.waveBanner = 0;
    seedItems(world, [
      { kind: 'shard', x: 200, y: 130 },
      { kind: 'shard', x: 330, y: 220 },
      { kind: 'nova', x: 620, y: 150 },
      { kind: 'mine', x: 690, y: 190 },
      { kind: 'shard', x: 760, y: 300 },
      { kind: 'mine', x: 150, y: 320 },
      { kind: 'shield', x: 480, y: 165 },
      { kind: 'shard', x: 540, y: 260 },
    ]);
    return true;
  }
  if (shot === 'combo') {
    startRun(world, seed);
    world.score = 4860;
    world.best = 4860;
    world.wave = 5;
    world.combo = 24;
    world.mult = 5;
    world.catches = 57;
    world.shipX = WORLD_W / 2 + 120;
    world.waveBanner = 0;
    seedItems(world, [
      { kind: 'nova', x: 300, y: 120 },
      { kind: 'shard', x: 430, y: 200 },
      { kind: 'shard', x: 560, y: 150 },
      { kind: 'mine', x: 700, y: 260 },
      { kind: 'nova', x: 180, y: 300 },
      { kind: 'shard', x: 820, y: 180 },
    ]);
    return true;
  }
  if (shot === 'over') {
    startRun(world, seed);
    world.state = 'over';
    world.score = 3420;
    world.best = 4860;
    world.wave = 4;
    world.lives = 0;
    world.combo = 0;
    world.mult = 1;
    world.newBest = false;
    seedItems(world, [
      { kind: 'shard', x: 240, y: 180 },
      { kind: 'mine', x: 720, y: 240 },
    ]);
    return true;
  }
  return false;
}

export { SHIP };
