# TIDEPOOL

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/unuserv01-lab/make-minecraft-01/rank.svg)](https://make.fun/leaderboard/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/unuserv01-lab/make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

A 2D voxel sandbox where the sea keeps its own schedule. Every 45 seconds the pool drains from row 26.5
down to row 34 and then floods back. Any rock under the water line turns wet and mines three times
faster, but the returning tide fills the shafts you dig: stay under for more than eight seconds and you
drown. Dig out 20 hidden shells, then stack a five-block tower at the flag on column 48.

Plays in desktop Chrome with keyboard and mouse, and on a phone in landscape with the on-screen
controls.

## Play locally

```sh
node serve.ts
```

Then open http://localhost:8080.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
