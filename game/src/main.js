// EMBER DRIFT — main: the game loop and the rules that hold it together.
// States: title → playing ⇄ paused → over → (R) playing again, instantly.
// Scoring: an orb pays 10 × chain, the chain climbing one step per orb
// and dying on a hit or after 4 quiet seconds. A pulse pops nearby
// jellies for 25 points each. Clearing a wave's orbs pays 150 and opens
// the next wave. Every death names its cause on screen.

import { AudioEngine } from './audio.js';
import { COLORS, GAME, ORB, PLAYER, VIEW, WAVES } from './config.js';
import {
  burst,
  circlesTouch,
  makeJelly,
  makePlayer,
  splitChildren,
  updateJelly,
  updateMine,
  updateOrb,
  updateParticles,
  updatePlayer,
  updateSplitter,
  updateSweeper,
} from './entities.js';
import { Input } from './input.js';
import {
  drawBackground,
  drawGameOver,
  drawHud,
  drawJelly,
  drawMine,
  drawOrb,
  drawParticles,
  drawPaused,
  drawPlayer,
  drawPulseRing,
  drawSplitter,
  drawSweeper,
  drawTitle,
  drawWaveBanner,
} from './render.js';
import { WaveDirector } from './waves.js';

const DEATH_CAUSES = {
  jelly: 'Struck by a drift-jelly — it was glowing pink, right in your path.',
  mine: 'Clipped a spike-mine — the red blinkers are armed and waiting.',
  sweeper: 'Cut down by a sweeper — the violet diamonds cross fast.',
  splitter: 'Swallowed by a splitter — pulse it apart before it reaches you.',
};

function makeAmbient() {
  const motes = [];
  for (let i = 0; i < 70; i++) {
    motes.push({
      x: Math.random() * VIEW.width,
      y: Math.random() * VIEW.height,
      size: 1 + Math.random() * 2,
      twinkle: 0.6 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() < 0.7 ? '#7fa8ff' : '#ffd27a',
      drift: 4 + Math.random() * 10,
    });
  }
  const reef = [];
  for (let i = 0; i < 9; i++) {
    reef.push({
      x: 40 + i * 110 + Math.random() * 40,
      w: 34 + Math.random() * 46,
      h: 30 + Math.random() * 90,
    });
  }
  return { motes, reef };
}

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.audio = new AudioEngine();
    this.ambient = makeAmbient();
    this.state = 'title';
    this.time = 0;
    this.score = 0;
    this.bestScore = 0;
    this.lives = GAME.startLives;
    this.chain = 1;
    this.chainTimer = 0;
    this.chainWindow = ORB.chainWindow;
    this.bestChain = 1;
    this.orbsTotal = 0;
    this.nextExtraLifeAt = GAME.extraLifeEvery;
    this.lastDeath = '';
    this.deathToastTimer = 0;
    this.waves = new WaveDirector();
    this.player = makePlayer();
    this.orbs = [];
    this.jellies = [];
    this.mines = [];
    this.sweepers = [];
    this.splitters = [];
    this.particles = [];
    this.pulseRings = [];
    this.paused = false;
    this._lastFrame = 0;
    this._raf = 0;
  }

  get wave() {
    return this.waves.wave;
  }

  get orbsCollectedThisWave() {
    return this.waves.orbsCollectedThisWave;
  }

  get orbsNeeded() {
    return this.waves.orbsNeeded;
  }

  start() {
    this.state = 'playing';
    this.score = 0;
    this.lives = GAME.startLives;
    this.chain = 1;
    this.chainTimer = 0;
    this.bestChain = 1;
    this.orbsTotal = 0;
    this.nextExtraLifeAt = GAME.extraLifeEvery;
    this.lastDeath = '';
    this.deathToastTimer = 0;
    this.player = makePlayer();
    this.orbs = [];
    this.jellies = [];
    this.mines = [];
    this.sweepers = [];
    this.splitters = [];
    this.particles = [];
    this.pulseRings = [];
    this.paused = false;
    this.waves.startWave(1, this);
    this.audio.ensure();
  }

  restart() {
    this.start();
  }

  gameOver(cause) {
    this.state = 'over';
    this.lastDeath = cause;
    if (this.score > this.bestScore) this.bestScore = this.score;
    burst(this.particles, this.player.x, this.player.y, COLORS.ember, 46, 260, 1.2, 4);
    burst(this.particles, this.player.x, this.player.y, COLORS.jelly, 24, 180, 1.0, 3);
    this.audio.gameOver();
  }

  loseLife(causeKey) {
    if (this.player.invuln > 0 || this.state !== 'playing') return;
    this.lives -= 1;
    this.chain = 1;
    this.chainTimer = 0;
    this.lastDeath = DEATH_CAUSES[causeKey] || 'The reef took you.';
    this.deathToastTimer = 3.5;
    this.audio.hit();
    burst(this.particles, this.player.x, this.player.y, COLORS.danger, 30, 220, 0.9, 4);
    if (this.lives <= 0) {
      this.gameOver(this.lastDeath);
      return;
    }
    this.player.invuln = 2.0;
    // Scatter the nearest hazards so the respawn is fair, not instant death.
    for (const list of [this.jellies, this.splitters, this.sweepers]) {
      for (const h of list) {
        const d = Math.hypot(h.x - this.player.x, h.y - this.player.y);
        if (d < 170) {
          h.x = h.x < VIEW.width / 2 ? 30 : VIEW.width - 30;
          h.y = 70 + Math.random() * (VIEW.height - 160);
        }
      }
    }
  }

  collectOrb(orb) {
    this.chainTimer = this.chainWindow;
    const gained = ORB.baseScore * this.chain;
    this.score += gained;
    this.orbsTotal += 1;
    this.waves.orbsCollectedThisWave += 1;
    this.audio.pickup(this.chain);
    burst(this.particles, orb.x, orb.y, COLORS.orbGlow, 10, 120, 0.6, 3);
    if (this.chain < ORB.chainMax) this.chain += ORB.chainStep;
    if (this.chain > this.bestChain) this.bestChain = this.chain;
    if (this.score >= this.nextExtraLifeAt) {
      this.lives += 1;
      this.nextExtraLifeAt += GAME.extraLifeEvery;
      this.audio.extraLife();
    }
    if (this.waves.cleared) {
      this.score += WAVES.clearBonus;
      this.audio.waveClear();
      this.waves.startWave(this.waves.wave + 1, this);
    }
  }

  firePulse() {
    if (this.player.pulseCooldown > 0 || this.state !== 'playing') return;
    this.player.pulseCooldown = PLAYER.pulseCooldown;
    this.audio.pulse();
    this.pulseRings.push({ x: this.player.x, y: this.player.y, radius: PLAYER.pulseRadius, age: 0, life: 0.35 });
    burst(this.particles, this.player.x, this.player.y, COLORS.emberHot, 14, 160, 0.5, 3);
    const inRange = (e) => Math.hypot(e.x - this.player.x, e.y - this.player.y) <= PLAYER.pulseRadius + e.radius;
    for (let i = this.jellies.length - 1; i >= 0; i--) {
      if (inRange(this.jellies[i])) {
        const j = this.jellies[i];
        burst(this.particles, j.x, j.y, COLORS.jelly, 16, 180, 0.7, 3);
        this.jellies.splice(i, 1);
        this.score += PLAYER.pulseKillScore;
        this.audio.pop();
      }
    }
    for (let i = this.splitters.length - 1; i >= 0; i--) {
      if (inRange(this.splitters[i])) {
        const s = this.splitters[i];
        burst(this.particles, s.x, s.y, COLORS.cyan, 18, 180, 0.7, 3);
        this.splitters.splice(i, 1);
        this.jellies.push(...splitChildren(s));
        this.score += PLAYER.pulseKillScore;
        this.audio.pop();
      }
    }
  }

  update(dt) {
    this.time += dt;
    // Ambient motes always drift, whatever the state.
    for (const m of this.ambient.motes) {
      m.x -= m.drift * dt;
      if (m.x < -4) {
        m.x = VIEW.width + 4;
        m.y = Math.random() * VIEW.height;
      }
    }
    updateParticles(this.particles, dt);
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      const r = this.pulseRings[i];
      r.age += dt;
      if (r.age >= r.life) this.pulseRings.splice(i, 1);
    }
    if (this.deathToastTimer > 0) this.deathToastTimer -= dt;
    if (this.state !== 'playing' || this.paused) return;

    this.audio.update(dt, this.waves.wave);
    updatePlayer(this.player, this.input, dt);
    this.waves.update(dt, this);

    if (this.chain > 1 || this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) {
        this.chain = 1;
        this.chainTimer = 0;
      }
    }

    for (const orb of this.orbs) updateOrb(orb, dt);
    for (const j of this.jellies) updateJelly(j, this.player, dt);
    for (const m of this.mines) updateMine(m, dt);
    for (const s of this.sweepers) updateSweeper(s, dt);
    for (const s of this.splitters) updateSplitter(s, this.player, dt);
    // Sweepers that cross the field leave the reef.
    this.sweepers = this.sweepers.filter((s) => s.x > -40 && s.x < VIEW.width + 40);

    // Orb collection.
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      if (circlesTouch(this.player, this.orbs[i])) {
        const orb = this.orbs[i];
        this.orbs.splice(i, 1);
        this.collectOrb(orb);
      }
    }

    // Hazard hits — each names its cause.
    if (this.player.invuln <= 0) {
      for (const j of this.jellies) {
        if (circlesTouch(this.player, j)) {
          this.loseLife('jelly');
          break;
        }
      }
      if (this.state === 'playing') {
        for (const m of this.mines) {
          if (m.armed && circlesTouch(this.player, m)) {
            this.loseLife('mine');
            break;
          }
        }
      }
      if (this.state === 'playing') {
        for (const s of this.sweepers) {
          if (circlesTouch(this.player, s)) {
            this.loseLife('sweeper');
            break;
          }
        }
      }
      if (this.state === 'playing') {
        for (const s of this.splitters) {
          if (circlesTouch(this.player, s)) {
            this.loseLife('splitter');
            break;
          }
        }
      }
    }
  }

  handleKeys() {
    const input = this.input;
    if (input.wasPressed('KeyM')) this.audio.toggleMute();
    if (input.wasPressed('KeyR')) {
      if (this.state === 'over' || this.state === 'playing') this.restart();
      return;
    }
    if (this.state === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasClicked()) {
        this.audio.ensure();
        this.start();
      }
      return;
    }
    if (this.state === 'over') {
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasClicked()) {
        this.restart();
      }
      return;
    }
    if (input.wasPressed('KeyP')) {
      this.paused = !this.paused;
      return;
    }
    if (this.paused) return;
    if (input.wasPressed('Space') || input.wasClicked()) this.firePulse();
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawBackground(ctx, this.time, this.ambient.motes, this.ambient.reef);
    if (this.state !== 'title') {
      for (const orb of this.orbs) drawOrb(ctx, orb);
      for (const m of this.mines) drawMine(ctx, m);
      for (const s of this.sweepers) drawSweeper(ctx, s);
      for (const s of this.splitters) drawSplitter(ctx, s);
      for (const j of this.jellies) drawJelly(ctx, j);
      if (this.state !== 'over') drawPlayer(ctx, this.player, this.time);
      for (const r of this.pulseRings) drawPulseRing(ctx, r);
      drawParticles(ctx, this.particles);
      drawHud(ctx, this);
      if (this.waves.bannerTimer > 0 && this.state === 'playing') {
        const frac = 1 - this.waves.bannerTimer / WAVES.bannerSeconds;
        drawWaveBanner(ctx, this.waves.bannerText, frac);
      }
      if (this.paused) drawPaused(ctx);
      if (this.state === 'over') drawGameOver(ctx, this);
    } else {
      drawTitle(ctx, this.time);
    }
  }

  frame = (now) => {
    const dt = Math.min(0.05, (now - this._lastFrame) / 1000 || 0.016);
    this._lastFrame = now;
    this.handleKeys();
    this.update(dt);
    this.render();
    this.input.endFrame();
    this._raf = requestAnimationFrame(this.frame);
  };

  run() {
    this._lastFrame = performance.now();
    this._raf = requestAnimationFrame(this.frame);
  }
}

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

// Fit the 960x640 play field into the window without stretching it:
// letterbox bars fill the rest, so the game looks the same on any screen.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);
const game = new Game(canvas);
game.run();

// Debug hooks for playtesting and screenshots: drive the game from a
// script without touching the keyboard. Not part of the play itself.
window.__ember = {
  game,
  state: () => game.state,
  score: () => game.score,
  lives: () => game.lives,
  wave: () => game.wave,
  chain: () => game.chain,
  orbs: () => game.orbs.length,
  jellies: () => game.jellies.length,
  start: () => game.start(),
  restart: () => game.restart(),
  firePulse: () => game.firePulse(),
  // Put an orb on the skiff so the next frame collects it.
  collectOne: () => {
    if (game.orbs.length === 0) return false;
    const orb = game.orbs[0];
    orb.x = game.player.x;
    orb.y = game.player.y;
    return true;
  },
  // Spawn a still jelly on the skiff, then hitByJelly() costs a life.
  spawnJellyAtPlayer: () => {
    const j = makeJelly(game.player.x, game.player.y, game.wave);
    j.speed = 0;
    game.jellies.push(j);
    return true;
  },
  // Put a jelly on the skiff so the next frame costs a life.
  hitByJelly: () => {
    game.player.invuln = 0;
    const j = game.jellies[0];
    if (!j) return false;
    j.x = game.player.x;
    j.y = game.player.y;
    j.speed = 0;
    return true;
  },
  setLives: (n) => {
    game.lives = n;
  },
  warpToWave: (n) => {
    game.waves.startWave(n, game);
  },
};

const status = document.getElementById('status');
window.setInterval(() => {
  status.textContent = `Ember Drift: ${game.state}, score ${game.score}, lives ${game.lives}, wave ${game.wave}`;
}, 500);
