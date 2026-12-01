// EMBER DRIFT — waves: what spawns, when, and how the reef gets meaner.
// Each wave asks the player to collect a set of light-orbs; clearing
// them pays a bonus and opens the next, harder wave. Hazards spawn on a
// tick that quickens with the wave number, and new hazard kinds join in
// as the waves climb: mines from wave 2, sweepers from wave 3, splitters
// from wave 4.

import { GAME, JELLY, ORB, VIEW, WAVES } from './config.js';
import { makeJelly, makeMine, makeOrb, makeSplitter, makeSweeper } from './entities.js';

function randomPointAwayFrom(player, minDist) {
  for (let tries = 0; tries < 20; tries++) {
    const x = 50 + Math.random() * (VIEW.width - 100);
    const y = 60 + Math.random() * (VIEW.height - 140);
    if (Math.hypot(x - player.x, y - player.y) >= minDist) return { x, y };
  }
  return { x: 60, y: 70 };
}

export class WaveDirector {
  constructor() {
    this.wave = 0;
    this.spawnTimer = 0;
    this.orbsCollectedThisWave = 0;
    this.orbsNeeded = GAME.orbsPerWave;
    this.bannerTimer = 0;
    this.bannerText = '';
  }

  startWave(n, world) {
    this.wave = n;
    this.orbsCollectedThisWave = 0;
    this.orbsNeeded = GAME.orbsPerWave;
    this.spawnTimer = 1.2;
    this.bannerTimer = WAVES.bannerSeconds;
    this.bannerText = n === 1 ? 'WAVE 1 — DRIFT IN' : `WAVE ${n}`;
    // Scatter the wave's orbs across the reef, away from the skiff.
    const count = ORB.perWaveBase + (n - 1) * ORB.perWaveGrowth;
    for (let i = 0; i < count; i++) {
      const p = randomPointAwayFrom(world.player, 150);
      world.orbs.push(makeOrb(p.x, p.y));
    }
    // A few mines are already waiting from wave 2 on.
    if (n >= 2) {
      const mines = Math.min(2 + n, 6);
      for (let i = 0; i < mines; i++) {
        const p = randomPointAwayFrom(world.player, 190);
        world.mines.push(makeMine(p.x, p.y));
      }
    }
  }

  /** Spawn one hazard of a kind the current wave allows. */
  spawnHazard(world) {
    const roll = Math.random();
    const edge = Math.random() < 0.5 ? 30 : VIEW.width - 30;
    const y = 70 + Math.random() * (VIEW.height - 160);
    if (this.wave >= 4 && roll < 0.16) {
      world.splitters.push(makeSplitter(edge, y));
    } else if (this.wave >= 3 && roll < 0.36) {
      world.sweepers.push(makeSweeper(edge, y, this.wave));
    } else if (this.wave >= 2 && roll < 0.52) {
      const p = randomPointAwayFrom(world.player, 170);
      world.mines.push(makeMine(p.x, p.y));
    } else {
      world.jellies.push(makeJelly(edge, y, this.wave));
    }
  }

  update(dt, world) {
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const interval = Math.max(
        WAVES.spawnIntervalMin,
        WAVES.spawnIntervalBase - this.wave * WAVES.spawnIntervalPerWave,
      );
      this.spawnTimer = interval * (0.8 + Math.random() * 0.4);
      this.spawnHazard(world);
    }
  }

  /** True when the wave's orb quota is collected. */
  get cleared() {
    return this.orbsCollectedThisWave >= this.orbsNeeded;
  }
}
