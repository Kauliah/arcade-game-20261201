// EMBER DRIFT — render: everything drawn on the canvas. The reef
// background (deep gradient, drifting motes, coral silhouettes), every
// entity with its own glow, and the HUD: score at the top, lives in the
// top-left corner, wave in the top-right, chain meter under the score.
// Overlays draw the title, the wave banner and the game-over screen.

import { COLORS, ORB, PLAYER, VIEW } from './config.js';

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function glowCircle(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawBackground(ctx, time, motes, reef) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLORS.deepMid);
  grad.addColorStop(0.55, COLORS.deep);
  grad.addColorStop(1, '#03040a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Reef silhouettes along the bottom: dark coral arches.
  ctx.fillStyle = COLORS.reef;
  for (const c of reef) {
    ctx.beginPath();
    ctx.moveTo(c.x - c.w, VIEW.height);
    ctx.quadraticCurveTo(c.x, VIEW.height - c.h, c.x + c.w, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting motes: tiny specks of light in the current.
  for (const m of motes) {
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(time * m.twinkle + m.phase));
    ctx.fillStyle = m.color;
    ctx.fillRect(m.x, m.y, m.size, m.size);
  }
  ctx.globalAlpha = 1;

  // A faint vignette so the eye stays on the play field.
  const vg = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.35,
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85,
  );
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawOrb(ctx, orb) {
  const pulse = 1 + 0.18 * Math.sin(orb.age * orb.bobSpeed + orb.bobPhase);
  glowCircle(ctx, orb.x, orb.y, orb.radius * 3.2, COLORS.orbGlow, 0.5);
  circle(ctx, orb.x, orb.y, orb.radius * pulse);
  ctx.fillStyle = COLORS.orb;
  ctx.fill();
  circle(ctx, orb.x, orb.y, orb.radius * 0.45 * pulse);
  ctx.fillStyle = '#fff8e0';
  ctx.fill();
}

export function drawJelly(ctx, j) {
  const wob = Math.sin(j.age * j.wobbleFreq * 2 + j.wobblePhase) * 0.12;
  glowCircle(ctx, j.x, j.y, j.radius * 2.4, COLORS.jelly, 0.45);
  // Bell: a dome that squashes as it drifts.
  ctx.fillStyle = COLORS.jelly;
  ctx.beginPath();
  ctx.arc(j.x, j.y, j.radius * (1 + wob), Math.PI, 0);
  ctx.quadraticCurveTo(j.x + j.radius, j.y + j.radius * 0.7, j.x, j.y + j.radius * 0.55);
  ctx.quadraticCurveTo(j.x - j.radius, j.y + j.radius * 0.7, j.x - j.radius, j.y);
  ctx.closePath();
  ctx.fill();
  // Trailing tentacles.
  ctx.strokeStyle = COLORS.jelly;
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(j.x + i * j.radius * 0.5, j.y + j.radius * 0.5);
    ctx.quadraticCurveTo(
      j.x + i * j.radius * 0.6 + Math.sin(j.age * 3 + i) * 4,
      j.y + j.radius * 1.2,
      j.x + i * j.radius * 0.45,
      j.y + j.radius * 1.5,
    );
    ctx.stroke();
  }
  // Glowing core.
  circle(ctx, j.x, j.y - j.radius * 0.15, j.radius * 0.3);
  ctx.fillStyle = COLORS.jellyCore;
  ctx.fill();
}

export function drawMine(ctx, m) {
  const blink = m.armed ? 0.6 + 0.4 * Math.sin(m.age * 6) : 0.25;
  glowCircle(ctx, m.x, m.y, m.radius * 2.6, COLORS.mine, blink * 0.7);
  // Spiked shell.
  ctx.fillStyle = '#2a0e16';
  ctx.strokeStyle = COLORS.mine;
  ctx.lineWidth = 2;
  circle(ctx, m.x, m.y, m.radius);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + m.age * 0.4;
    ctx.beginPath();
    ctx.moveTo(m.x + Math.cos(a) * m.radius * 0.9, m.y + Math.sin(a) * m.radius * 0.9);
    ctx.lineTo(m.x + Math.cos(a) * (m.radius + 7), m.y + Math.sin(a) * (m.radius + 7));
    ctx.stroke();
  }
  circle(ctx, m.x, m.y, m.radius * 0.32);
  ctx.fillStyle = m.armed ? COLORS.mine : '#7a2b33';
  ctx.fill();
}

export function drawSweeper(ctx, s) {
  glowCircle(ctx, s.x, s.y, s.radius * 2.2, COLORS.violet, 0.5);
  ctx.fillStyle = COLORS.violet;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - s.radius);
  ctx.lineTo(s.x + s.radius * 0.9, s.y);
  ctx.lineTo(s.x, s.y + s.radius);
  ctx.lineTo(s.x - s.radius * 0.9, s.y);
  ctx.closePath();
  ctx.fill();
  circle(ctx, s.x, s.y, s.radius * 0.3);
  ctx.fillStyle = '#efe9ff';
  ctx.fill();
}

export function drawSplitter(ctx, s) {
  const wob = Math.sin(s.age * 2.2) * 0.08;
  glowCircle(ctx, s.x, s.y, s.radius * 2.4, COLORS.cyan, 0.45);
  ctx.fillStyle = COLORS.cyan;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.radius * (1 + wob), 0, Math.PI * 2);
  ctx.fill();
  // Two nuclei: the two jellies waiting inside.
  ctx.fillStyle = '#062a33';
  circle(ctx, s.x - s.radius * 0.4, s.y, s.radius * 0.28);
  ctx.fill();
  circle(ctx, s.x + s.radius * 0.4, s.y, s.radius * 0.28);
  ctx.fill();
  ctx.strokeStyle = '#e8fbff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - s.radius * 0.7);
  ctx.lineTo(s.x, s.y + s.radius * 0.7);
  ctx.stroke();
}

export function drawPlayer(ctx, p, time) {
  const flicker = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  if (flicker) return; // Ghost blink while invulnerable.
  // Lantern glow.
  glowCircle(ctx, p.x, p.y, 64, COLORS.ember, 0.55);
  glowCircle(ctx, p.x, p.y, 30, COLORS.emberHot, 0.8);
  // Skiff hull: a small dart pointing where it faces.
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.fillStyle = '#2b1d12';
  ctx.strokeStyle = COLORS.ember;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // The lantern itself.
  circle(ctx, 0, 0, 6.5);
  ctx.fillStyle = COLORS.emberHot;
  ctx.fill();
  circle(ctx, 0, 0, 3);
  ctx.fillStyle = '#fff3cf';
  ctx.fill();
  ctx.restore();
  // Pulse ring while the blast is on cooldown: shows when it is ready.
  if (p.pulseCooldown > 0) {
    const frac = 1 - p.pulseCooldown / PLAYER.pulseCooldown;
    ctx.strokeStyle = `rgba(255, 179, 71, ${0.25 + 0.35 * frac})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.pulseRadius * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawPulseRing(ctx, ring) {
  const frac = ring.age / ring.life;
  ctx.strokeStyle = `rgba(255, 210, 122, ${1 - frac})`;
  ctx.lineWidth = 3 + 4 * (1 - frac);
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, ring.radius * frac, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, game) {
  const pad = 18;
  ctx.textBaseline = 'top';
  // Score, centred at the top.
  ctx.textAlign = 'center';
  ctx.font = '700 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(game.score).padStart(6, '0'), VIEW.width / 2, pad);
  ctx.font = '600 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SCORE', VIEW.width / 2, pad + 38);
  // Chain meter under the score.
  if (game.chain > 1) {
    const frac = game.chainTimer / game.chainWindow;
    ctx.fillStyle = 'rgba(255, 191, 71, 0.25)';
    ctx.fillRect(VIEW.width / 2 - 70, pad + 58, 140, 6);
    ctx.fillStyle = COLORS.ember;
    ctx.fillRect(VIEW.width / 2 - 70, pad + 58, 140 * frac, 6);
    ctx.font = '700 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.emberHot;
    ctx.fillText(`CHAIN x${game.chain}`, VIEW.width / 2, pad + 68);
  }
  // Lives in the top-left corner: lantern icons.
  ctx.textAlign = 'left';
  ctx.font = '600 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('LIVES', pad, pad);
  for (let i = 0; i < game.lives; i++) {
    const x = pad + 8 + i * 26;
    const y = pad + 30;
    glowCircle(ctx, x, y, 12, COLORS.ember, 0.6);
    circle(ctx, x, y, 6);
    ctx.fillStyle = COLORS.emberHot;
    ctx.fill();
  }
  // Wave in the top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('WAVE', VIEW.width - pad, pad);
  ctx.font = '700 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(game.wave), VIEW.width - pad, pad + 16);
  ctx.font = '600 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(`ORBS ${game.orbsCollectedThisWave}/${game.orbsNeeded}`, VIEW.width - pad, pad + 48);
  // Death toast: the reason the last life was lost (playing only — the
  // game-over screen names the cause again on its own).
  if (game.deathToastTimer > 0 && game.lastDeath && game.state === 'playing') {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, game.deathToastTimer);
    ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.danger;
    ctx.fillText(game.lastDeath, VIEW.width / 2, VIEW.height - 64);
    ctx.globalAlpha = 1;
  }
}

function centeredText(ctx, lines, y, gap) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let cy = y;
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, VIEW.width / 2, cy);
    cy += gap;
  }
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(3, 4, 10, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const bob = Math.sin(time * 1.4) * 6;
  centeredText(ctx, [
    { text: 'EMBER DRIFT', font: '800 64px "Trebuchet MS", Verdana, sans-serif', color: COLORS.emberHot },
    { text: 'a lantern-skiff arcade drift through the dark reef', font: '400 18px "Trebuchet MS", Verdana, sans-serif', color: COLORS.dim },
  ], 170 + bob, 30);
  glowCircle(ctx, VIEW.width / 2, 260 + bob, 90, COLORS.ember, 0.5);
  centeredText(ctx, [
    { text: 'WASD / ARROWS — steer the skiff', font: '600 18px "Trebuchet MS", Verdana, sans-serif', color: COLORS.text },
    { text: 'CLICK or SPACE — pulse blast (pops jellies close by)', font: '600 18px "Trebuchet MS", Verdana, sans-serif', color: COLORS.text },
    { text: 'Collect light-orbs to build your CHAIN — a long chain pays big.', font: '600 18px "Trebuchet MS", Verdana, sans-serif', color: COLORS.emberHot },
    { text: 'One hit breaks the chain and costs a life. Dodge jellies, mines,', font: '400 16px "Trebuchet MS", Verdana, sans-serif', color: COLORS.dim },
    { text: 'sweepers and splitters. Clear a wave to go deeper.', font: '400 16px "Trebuchet MS", Verdana, sans-serif', color: COLORS.dim },
  ], 380, 34);
  const blink = 0.55 + 0.45 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  centeredText(ctx, [
    { text: 'PRESS ENTER OR CLICK TO BEGIN', font: '700 22px "Trebuchet MS", Verdana, sans-serif', color: COLORS.text },
    { text: 'M — mute · R — restart anytime', font: '400 14px "Trebuchet MS", Verdana, sans-serif', color: COLORS.dim },
  ], 560, 28);
  ctx.globalAlpha = 1;
}

export function drawWaveBanner(ctx, text, frac) {
  const alpha = frac < 0.15 ? frac / 0.15 : frac > 0.7 ? (1 - frac) / 0.3 : 1;
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.emberHot;
  ctx.fillText(text, VIEW.width / 2, VIEW.height / 2 - 60);
  ctx.globalAlpha = 1;
}

export function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(3, 4, 10, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  centeredText(ctx, [
    { text: 'THE LIGHT GOES OUT', font: '800 52px "Trebuchet MS", Verdana, sans-serif', color: COLORS.danger },
    { text: game.lastDeath || 'The reef claims another lantern.', font: '400 19px "Trebuchet MS", Verdana, sans-serif', color: COLORS.text },
    { text: `FINAL SCORE  ${String(game.score).padStart(6, '0')}`, font: '700 30px "Trebuchet MS", Verdana, sans-serif', color: COLORS.emberHot },
    { text: `Wave reached: ${game.wave}  ·  Orbs gathered: ${game.orbsTotal}  ·  Best chain: x${game.bestChain}`, font: '400 17px "Trebuchet MS", Verdana, sans-serif', color: COLORS.dim },
    { text: `Best this session: ${String(game.bestScore).padStart(6, '0')}`, font: '400 17px "Trebuchet MS", Verdana, sans-serif', color: COLORS.dim },
  ], 200, 52);
  const blink = 0.55 + 0.45 * Math.sin(game.time * 4);
  ctx.globalAlpha = blink;
  centeredText(ctx, [
    { text: 'PRESS R TO DRIFT AGAIN', font: '700 24px "Trebuchet MS", Verdana, sans-serif', color: COLORS.text },
  ], 480, 30);
  ctx.globalAlpha = 1;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 4, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  centeredText(ctx, [
    { text: 'PAUSED', font: '800 44px "Trebuchet MS", Verdana, sans-serif', color: COLORS.text },
    { text: 'Press P to resume', font: '400 18px "Trebuchet MS", Verdana, sans-serif', color: COLORS.dim },
  ], VIEW.height / 2 - 30, 40);
}
