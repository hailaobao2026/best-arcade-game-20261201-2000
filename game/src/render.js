// NOVA HARVEST — every pixel the player sees. The HUD is drawn
// on the canvas so a screenshot always shows it: score across the
// top, lives (hearts) top-left, wave top-right, combo under the
// score. Title, pause and game-over are overlays on the live scene.
import { WORLD_W, WORLD_H, SHIP, LIVES_MAX, COLORS } from './config.js';

let nebula = null;

function buildNebula() {
  const off = document.createElement('canvas');
  off.width = WORLD_W;
  off.height = WORLD_H;
  const g = off.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, WORLD_H);
  bg.addColorStop(0, '#0a0620');
  bg.addColorStop(0.55, '#070818');
  bg.addColorStop(1, '#12081f');
  g.fillStyle = bg;
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  const blobs = [
    [200, 150, 260, 'rgba(64, 140, 255, 0.13)'],
    [760, 110, 220, 'rgba(178, 80, 255, 0.12)'],
    [480, 420, 300, 'rgba(255, 80, 180, 0.07)'],
    [120, 520, 200, 'rgba(58, 226, 255, 0.08)'],
    [840, 520, 200, 'rgba(255, 201, 58, 0.06)'],
  ];
  for (const [x, y, r, color] of blobs) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return off;
}

function drawHeart(g, x, y, size, filled) {
  g.save();
  g.translate(x, y);
  g.scale(size / 16, size / 16);
  g.beginPath();
  g.moveTo(0, 5);
  g.bezierCurveTo(-9, -3, -5, -11, 0, -5);
  g.bezierCurveTo(5, -11, 9, -3, 0, 5);
  g.closePath();
  if (filled) {
    g.fillStyle = '#ff4d6d';
    g.shadowColor = '#ff4d6d';
    g.shadowBlur = 10;
    g.fill();
  } else {
    g.strokeStyle = 'rgba(255,77,109,0.4)';
    g.lineWidth = 1.6;
    g.stroke();
  }
  g.restore();
}

function drawShard(g, item) {
  g.save();
  g.translate(item.x, item.y);
  g.rotate(item.angle * 0.4);
  g.shadowColor = COLORS.shard;
  g.shadowBlur = 14;
  g.fillStyle = COLORS.shard;
  g.beginPath();
  g.moveTo(0, -13);
  g.lineTo(9, 0);
  g.lineTo(0, 13);
  g.lineTo(-9, 0);
  g.closePath();
  g.fill();
  g.shadowBlur = 0;
  g.fillStyle = COLORS.shardCore;
  g.beginPath();
  g.moveTo(0, -7);
  g.lineTo(4.5, 0);
  g.lineTo(0, 7);
  g.lineTo(-4.5, 0);
  g.closePath();
  g.fill();
  g.restore();
}

function drawNova(g, item, time) {
  const pulse = 1 + 0.12 * Math.sin(time * 6 + item.x);
  g.save();
  g.translate(item.x, item.y);
  g.scale(pulse, pulse);
  g.rotate(item.angle * 0.25);
  g.shadowColor = COLORS.nova;
  g.shadowBlur = 20;
  g.fillStyle = COLORS.nova;
  g.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 17 : 7;
    g[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  g.shadowBlur = 0;
  g.fillStyle = COLORS.novaCore;
  g.beginPath();
  g.arc(0, 0, 6, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawMine(g, item, time) {
  g.save();
  g.translate(item.x, item.y);
  g.rotate(item.angle * 0.5);
  g.shadowColor = COLORS.mine;
  g.shadowBlur = 14;
  g.fillStyle = '#3a0d1d';
  g.strokeStyle = COLORS.mine;
  g.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    g.beginPath();
    g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
    g.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
    g.stroke();
  }
  g.beginPath();
  g.arc(0, 0, 13, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  const blink = 0.5 + 0.5 * Math.sin(time * 8 + item.x);
  g.fillStyle = `rgba(255, 214, 222, ${0.55 + 0.45 * blink})`;
  g.beginPath();
  g.arc(0, 0, 4.5, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawShieldPickup(g, item) {
  g.save();
  g.translate(item.x, item.y);
  g.shadowColor = COLORS.shield;
  g.shadowBlur = 16;
  g.strokeStyle = COLORS.shield;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 12, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = COLORS.shieldCore;
  g.font = 'bold 13px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('+', 0, 1);
  g.restore();
}

function drawShip(g, world) {
  const x = world.shipX;
  const y = SHIP.y;
  g.save();
  g.translate(x, y);
  g.rotate(world.shipTilt);
  // Engine flame.
  const flame = 16 + Math.random() * 10;
  const grad = g.createLinearGradient(0, 14, 0, 14 + flame);
  grad.addColorStop(0, 'rgba(255, 201, 58, 0.95)');
  grad.addColorStop(0.5, 'rgba(255, 120, 60, 0.8)');
  grad.addColorStop(1, 'rgba(255, 60, 120, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(-9, 14);
  g.lineTo(0, 14 + flame);
  g.lineTo(9, 14);
  g.closePath();
  g.fill();
  // Hull: a wide scoop with a glowing rim.
  g.shadowColor = COLORS.ship;
  g.shadowBlur = 16;
  const hull = g.createLinearGradient(-SHIP.w / 2, 0, SHIP.w / 2, 0);
  hull.addColorStop(0, '#1b6f8f');
  hull.addColorStop(0.5, '#39c6e8');
  hull.addColorStop(1, '#1b6f8f');
  g.fillStyle = hull;
  g.beginPath();
  g.moveTo(-SHIP.w / 2, 12);
  g.lineTo(-SHIP.w / 2 + 10, -8);
  g.lineTo(-18, -14);
  g.lineTo(18, -14);
  g.lineTo(SHIP.w / 2 - 10, -8);
  g.lineTo(SHIP.w / 2, 12);
  g.quadraticCurveTo(0, 20, -SHIP.w / 2, 12);
  g.closePath();
  g.fill();
  g.shadowBlur = 0;
  // Cockpit and rim light.
  g.fillStyle = '#eafcff';
  g.beginPath();
  g.ellipse(0, -8, 10, 5.5, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = COLORS.shipAccent;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-SHIP.w / 2 + 8, -8);
  g.lineTo(-18, -14);
  g.lineTo(18, -14);
  g.lineTo(SHIP.w / 2 - 8, -8);
  g.stroke();
  if (world.shield) {
    g.strokeStyle = 'rgba(93, 255, 143, 0.85)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(0, 0, SHIP.w / 2 + 12, 30, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
}

function drawHud(g, world) {
  g.textBaseline = 'alphabetic';
  // Score, top centre.
  g.textAlign = 'center';
  g.fillStyle = COLORS.text;
  g.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  g.shadowColor = 'rgba(58, 226, 255, 0.7)';
  g.shadowBlur = 12;
  g.fillText(String(world.score).padStart(6, '0'), WORLD_W / 2, 44);
  g.shadowBlur = 0;
  g.fillStyle = COLORS.dim;
  g.font = 'bold 11px "Segoe UI", Arial, sans-serif';
  g.fillText('S C O R E', WORLD_W / 2, 62);
  // Combo bar under the score.
  if (world.mult > 1 || world.combo > 0) {
    const w = 120;
    const frac = (world.combo % 5) / 5;
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(WORLD_W / 2 - w / 2, 72, w, 6);
    g.fillStyle = world.mult >= 5 ? '#ffc93a' : '#3ae2ff';
    g.fillRect(WORLD_W / 2 - w / 2, 72, w * frac, 6);
    g.fillStyle = COLORS.text;
    g.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    g.fillText(`COMBO x${world.mult}`, WORLD_W / 2, 96);
  }
  // Lives, top-left.
  g.textAlign = 'left';
  for (let i = 0; i < LIVES_MAX; i += 1) {
    drawHeart(g, 34 + i * 30, 34, 22, i < world.lives);
  }
  if (world.shield) {
    g.fillStyle = '#5dff8f';
    g.font = 'bold 12px "Segoe UI", Arial, sans-serif';
    g.fillText('SHIELD', 24, 66);
  }
  // Wave, top-right.
  g.textAlign = 'right';
  g.fillStyle = COLORS.text;
  g.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  g.fillText(`WAVE ${world.wave}`, WORLD_W - 24, 42);
  g.fillStyle = COLORS.dim;
  g.font = 'bold 11px "Segoe UI", Arial, sans-serif';
  g.fillText('BEST  ' + String(world.best).padStart(6, '0'), WORLD_W - 24, 62);
}

function overlay(g, world, lines, accent) {
  g.fillStyle = 'rgba(4, 5, 16, 0.62)';
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  g.textAlign = 'center';
  let y = 218;
  for (const line of lines) {
    if (line.kind === 'title') {
      g.fillStyle = accent;
      g.font = 'bold 64px "Segoe UI", Arial, sans-serif';
      g.shadowColor = accent;
      g.shadowBlur = 26;
      g.fillText(line.text, WORLD_W / 2, y);
      g.shadowBlur = 0;
      y += 66;
    } else if (line.kind === 'sub') {
      g.fillStyle = COLORS.text;
      g.font = '20px "Segoe UI", Arial, sans-serif';
      g.fillText(line.text, WORLD_W / 2, y);
      y += 36;
    } else if (line.kind === 'dim') {
      g.fillStyle = COLORS.dim;
      g.font = '15px "Segoe UI", Arial, sans-serif';
      g.fillText(line.text, WORLD_W / 2, y);
      y += 28;
    } else if (line.kind === 'score') {
      g.fillStyle = '#ffc93a';
      g.font = 'bold 40px "Segoe UI", Arial, sans-serif';
      g.shadowColor = '#ffc93a';
      g.shadowBlur = 18;
      g.fillText(line.text, WORLD_W / 2, y);
      g.shadowBlur = 0;
      y += 56;
    } else if (line.kind === 'gap') {
      y += 18;
    }
  }
}

export function render(g, world, time) {
  if (!nebula) nebula = buildNebula();
  g.save();
  if (world.shake > 0) {
    g.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  g.drawImage(nebula, 0, 0);
  for (const star of world.stars) {
    g.globalAlpha = 0.35 + star.layer * 0.2;
    g.fillStyle = '#cfe8ff';
    g.fillRect(star.x, star.y, star.size, star.size);
  }
  g.globalAlpha = 1;
  // Floor glow line.
  g.fillStyle = 'rgba(58, 226, 255, 0.14)';
  g.fillRect(0, WORLD_H - 34, WORLD_W, 2);

  for (const item of world.items) {
    if (item.kind === 'shard') drawShard(g, item);
    else if (item.kind === 'nova') drawNova(g, item, time);
    else if (item.kind === 'mine') drawMine(g, item, time);
    else drawShieldPickup(g, item);
  }

  for (const p of world.particles) {
    g.globalAlpha = Math.max(0, p.life / p.maxLife);
    g.fillStyle = p.color;
    g.beginPath();
    g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  drawShip(g, world);

  for (const f of world.flashes) {
    g.globalAlpha = Math.max(0, f.life / 0.9);
    g.fillStyle = f.color;
    g.font = 'bold 18px "Segoe UI", Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText(f.text, f.x, f.y);
  }
  g.globalAlpha = 1;

  if (world.waveBanner > 0 && world.state === 'playing') {
    g.globalAlpha = Math.min(1, world.waveBanner);
    g.textAlign = 'center';
    g.fillStyle = '#ffc93a';
    g.font = 'bold 44px "Segoe UI", Arial, sans-serif';
    g.shadowColor = '#ffc93a';
    g.shadowBlur = 22;
    g.fillText(`WAVE ${world.wave}`, WORLD_W / 2, WORLD_H / 2 - 40);
    g.shadowBlur = 0;
    g.globalAlpha = 1;
  }

  drawHud(g, world);

  if (world.hurtFlash > 0) {
    g.fillStyle = `rgba(255, 40, 80, ${world.hurtFlash * 0.35})`;
    g.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  if (world.state === 'title') {
    overlay(g, world, [
      { kind: 'title', text: 'NOVA HARVEST' },
      { kind: 'sub', text: 'Catch the falling starshards. Dodge the void mines.' },
      { kind: 'dim', text: 'Gold novas pay 5x — they fall beside the mines. Streaks build your combo.' },
      { kind: 'dim', text: 'Move:  ← →  /  A D  /  mouse      ·      P pause      ·      R restart' },
      { kind: 'gap' },
      { kind: 'sub', text: world.best > 0 ? `BEST  ${world.best}` : 'No harvest yet — press ENTER or click to fly' },
      { kind: 'dim', text: world.best > 0 ? 'Press ENTER or click to fly' : '' },
    ], '#3ae2ff');
  } else if (world.state === 'paused') {
    overlay(g, world, [
      { kind: 'title', text: 'PAUSED' },
      { kind: 'sub', text: `Score ${world.score}  ·  Wave ${world.wave}` },
      { kind: 'dim', text: 'Press P to keep flying' },
    ], '#8fa3c8');
  } else if (world.state === 'over') {
    overlay(g, world, [
      { kind: 'title', text: 'GAME OVER' },
      { kind: 'score', text: `FINAL SCORE  ${world.score}` },
      { kind: 'sub', text: world.newBest ? '★ NEW BEST HARVEST ★' : `Best ${world.best}  ·  reached Wave ${world.wave}` },
      { kind: 'gap' },
      { kind: 'dim', text: 'Press R or ENTER — or click — to harvest again' },
    ], '#ff4d6d');
  }
  g.restore();
}
