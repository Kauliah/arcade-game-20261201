// EMBER DRIFT — entities: the skiff, light-orbs, drift-jellies,
// spike-mines, sweepers, splitters and the spark particles they leave
// behind. Plain data plus the small update rules that move them.

import { JELLY, MINE, ORB, PLAYER, SPLITTER, SWEEPER, VIEW } from './config.js';

export function makePlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height - 110,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    angle: -Math.PI / 2,
    invuln: 0,
    pulseCooldown: 0,
    alive: true,
    // Facing follows the mouse when it moves, else the travel direction.
    mouseAim: false,
  };
}

export function makeOrb(x, y) {
  return {
    kind: 'orb',
    x,
    y,
    radius: ORB.radius,
    bobPhase: Math.random() * Math.PI * 2,
    bobSpeed: 2.2 + Math.random() * 1.4,
    age: 0,
  };
}

export function makeJelly(x, y, wave, radius = JELLY.radius) {
  const speed = JELLY.baseSpeed + wave * JELLY.speedPerWave;
  return {
    kind: 'jelly',
    x,
    y,
    radius,
    speed: speed * (0.85 + Math.random() * 0.3),
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleAmp: JELLY.wobbleAmp,
    wobbleFreq: JELLY.wobbleFreq * (0.8 + Math.random() * 0.4),
    age: 0,
  };
}

export function makeMine(x, y) {
  return {
    kind: 'mine',
    x,
    y,
    radius: MINE.radius,
    // Mines ride the reef current: slow sideways drift, gentle bob.
    drift: (Math.random() < 0.5 ? -1 : 1) * MINE.driftSpeed * (0.6 + Math.random() * 0.8),
    bobPhase: Math.random() * Math.PI * 2,
    age: 0,
    armed: false,
  };
}

export function makeSweeper(x, y, wave) {
  const dir = x < VIEW.width / 2 ? 1 : -1;
  return {
    kind: 'sweeper',
    x,
    y,
    radius: SWEEPER.radius,
    vx: dir * (SWEEPER.baseSpeed + wave * SWEEPER.speedPerWave),
    age: 0,
  };
}

export function makeSplitter(x, y) {
  return {
    kind: 'splitter',
    x,
    y,
    radius: SPLITTER.radius,
    speed: SPLITTER.speed * (0.85 + Math.random() * 0.3),
    wobblePhase: Math.random() * Math.PI * 2,
    age: 0,
  };
}

export function makeParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  return {
    x,
    y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    color,
    life,
    maxLife: life,
    size,
  };
}

export function burst(particles, x, y, color, count, speed, life, size) {
  for (let i = 0; i < count; i++) {
    particles.push(makeParticle(x, y, color, speed * (0.4 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.7), size * (0.7 + Math.random() * 0.6)));
  }
}

/** Distance between two circle entities. */
export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function circlesTouch(a, b) {
  return dist(a, b) < a.radius + b.radius;
}

/** Keep a point inside the play field with a soft margin. */
export function clampToField(e, margin) {
  e.x = Math.max(margin, Math.min(VIEW.width - margin, e.x));
  e.y = Math.max(margin, Math.min(VIEW.height - margin, e.y));
}

export function updatePlayer(p, input, dt) {
  const axis = input.moveAxis();
  p.vx += axis.x * PLAYER.accel * dt;
  p.vy += axis.y * PLAYER.accel * dt;
  const drag = Math.exp(-PLAYER.drag * dt);
  p.vx *= drag;
  p.vy *= drag;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * PLAYER.maxSpeed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToField(p, p.radius + 4);
  // Face the mouse when the player aims with it, else face travel.
  if (input.mouse.x !== 0 || input.mouse.y !== 0) {
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    if (Math.hypot(dx, dy) > 24) {
      p.angle = Math.atan2(dy, dx);
      p.mouseAim = true;
    }
  }
  if (speed > 30 && !p.mouseAim) p.angle = Math.atan2(p.vy, p.vx);
  if (p.invuln > 0) p.invuln -= dt;
  if (p.pulseCooldown > 0) p.pulseCooldown -= dt;
}

export function updateOrb(orb, dt) {
  orb.age += dt;
  orb.y += Math.sin(orb.age * orb.bobSpeed + orb.bobPhase) * 8 * dt;
}

export function updateJelly(j, player, dt) {
  j.age += dt;
  const dx = player.x - j.x;
  const dy = player.y - j.y;
  const d = Math.hypot(dx, dy) || 1;
  j.x += (dx / d) * j.speed * dt;
  j.y += (dy / d) * j.speed * dt;
  // Sideways wobble so the drift reads as alive, not homing.
  const wob = Math.sin(j.age * j.wobbleFreq + j.wobblePhase) * j.wobbleAmp * dt;
  j.x += (-dy / d) * wob;
  j.y += (dx / d) * wob;
  clampToField(j, j.radius);
}

export function updateMine(m, dt) {
  m.age += dt;
  m.x += m.drift * dt;
  if (m.x < m.radius + 4 || m.x > VIEW.width - m.radius - 4) m.drift *= -1;
  m.y += Math.sin(m.age * 0.9 + m.bobPhase) * 6 * dt;
  if (!m.armed && m.age > MINE.armSeconds) m.armed = true;
}

export function updateSweeper(s, dt) {
  s.age += dt;
  s.x += s.vx * dt;
  s.y += Math.sin(s.age * 2.4) * 26 * dt;
}

export function updateSplitter(s, player, dt) {
  // Splitters drift like jellies but slower and without the wobble.
  s.age += dt;
  const dx = player.x - s.x;
  const dy = player.y - s.y;
  const d = Math.hypot(dx, dy) || 1;
  s.x += (dx / d) * s.speed * dt;
  s.y += (dy / d) * s.speed * dt;
  clampToField(s, s.radius);
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2.2 * dt);
    p.vy *= Math.exp(-2.2 * dt);
  }
}

/** Split a splitter into small jellies that keep drifting. */
export function splitChildren(s) {
  const kids = [];
  for (let i = 0; i < SPLITTER.children; i++) {
    const k = makeJelly(s.x + (i === 0 ? -14 : 14), s.y, 1, SPLITTER.childRadius);
    k.speed = JELLY.baseSpeed * 1.5;
    kids.push(k);
  }
  return kids;
}
