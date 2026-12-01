// EMBER DRIFT — configuration: every tunable number lives here so the
// rest of the game reads plain English instead of magic numbers.

export const VIEW = { width: 960, height: 640 };

export const COLORS = {
  deep: '#05060f',
  deepMid: '#0a0d24',
  reef: '#101736',
  ember: '#ffb347',
  emberHot: '#ffd27a',
  cyan: '#4de3ff',
  violet: '#9b7bff',
  jelly: '#ff5d8f',
  jellyCore: '#ffd6e7',
  mine: '#ff3b30',
  orb: '#ffe9a8',
  orbGlow: '#ffbf47',
  text: '#f4f1ff',
  dim: '#8d92b8',
  danger: '#ff4d6d',
};

export const PLAYER = {
  radius: 15,
  accel: 1500,
  maxSpeed: 340,
  drag: 4.2,
  // A hit costs a life and grants this many seconds of ghost time.
  invulnSeconds: 2.0,
  // Pulse blast: radius, cooldown, and the score a jelly destroyed by it pays.
  pulseRadius: 120,
  pulseCooldown: 0.85,
  pulseKillScore: 25,
};

export const ORB = {
  radius: 9,
  baseScore: 10,
  // Chain: each orb collected while the chain is alive raises the
  // multiplier by one step (x1, x2, ...). The chain dies if no orb is
  // collected for CHAIN_WINDOW seconds, or when the skiff is hit.
  chainWindow: 4.0,
  chainStep: 1,
  chainMax: 12,
  // How many orbs a wave starts with, plus this many per wave.
  perWaveBase: 8,
  perWaveGrowth: 2,
};

export const JELLY = {
  radius: 17,
  baseSpeed: 42,
  speedPerWave: 6,
  wobbleAmp: 34,
  wobbleFreq: 1.7,
};

export const MINE = {
  radius: 13,
  // Mines drift with the current and blink before they arm.
  driftSpeed: 14,
  armSeconds: 1.2,
};

export const SWEEPER = {
  radius: 15,
  baseSpeed: 120,
  speedPerWave: 9,
};

export const SPLITTER = {
  radius: 22,
  speed: 34,
  // A splitter hit by a pulse breaks into this many small jellies.
  children: 2,
  childRadius: 10,
};

export const WAVES = {
  // Seconds between spawn ticks; a tick drops one hazard.
  spawnIntervalBase: 2.6,
  spawnIntervalMin: 0.9,
  spawnIntervalPerWave: 0.14,
  // Orbs collected to clear the wave and move on.
  clearBonus: 150,
  // Wave banner display time.
  bannerSeconds: 2.2,
};

export const GAME = {
  startLives: 3,
  // A wave is cleared when this many orbs of it are collected.
  orbsPerWave: 10,
  // Extra life every this many points (once per threshold).
  extraLifeEvery: 2500,
  // Points for surviving a wave clear.
  waveClearBonus: 150,
};

export const AUDIO = {
  masterVolume: 0.5,
  musicVolume: 0.16,
};
