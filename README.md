# TIDEPOOL

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/unuserv01-lab/make-minecraft-01/rank.svg)](https://make.fun/leaderboard/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/unuserv01-lab/make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

A 2D voxel tide-pool sandbox with a twist: the sea breathes. Every 45 seconds the water drains out of the
central basin to row 34, then floods back up to row 26.5. Submerged rock turns wet and mines three times
faster, but the tide floods the shafts you dig — stay under for more than 8 seconds and you drown. Collect
20 hidden shells, then raise a 5-block tower at the flag on column 48. Plays on desktop Chrome with keyboard
and mouse, and on a phone in landscape with on-screen controls.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080.

Hand it in with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
