# arcade-game-20261201

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Kauliah/arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Kauliah/arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

EMBER DRIFT — pilot a lantern-skiff through a dark neon reef, chain light-orbs for big scores, and dodge drift-jellies, spike-mines, sweepers and splitters. Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

## Run it

```sh
npx serve game
# or: python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

No build step, no network requests: `game/index.html` is plain static files and plays in desktop Chrome.

## How to play

- **WASD / arrow keys** — steer the skiff (same-frame controls).
- **Click or Space** — pulse blast: pops nearby jellies and splits splitters.
- **Collect light-orbs** — each one pays 10 × your chain; the chain climbs with every orb and dies if you go 4 seconds without one or take a hit. A long chain pays big — risk it.
- **Dodge** drift-jellies, spike-mines, sweepers and splitters. A hit costs a life, breaks the chain, and the game tells you exactly what killed you.
- **Clear a wave** by collecting its orbs to go deeper: more hazards, faster currents, new patterns.
- **R** — instant restart. **P** — pause. **M** — mute.

All art is drawn in code and all sound and music are synthesized with WebAudio — no audio files, no copied assets.

---

<sub>Entered on [make.fun](https://make.fun/?ref=1807xzra&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
