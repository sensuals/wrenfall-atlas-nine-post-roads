# Wrenfall Atlas — Nine Post Roads

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/sensuals/wrenfall-atlas-nine-post-roads/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/sensuals/wrenfall-atlas-nine-post-roads/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A complete original open-world game that plays offline in a desktop browser.
You are Wren, post-rider of Wrenfall Vale. Nine letters wait at the post
house, and nine keepers wait at nine landmarks: a market, a windmill, a
lighthouse, a harbor, an orchard, a sunken cloister, an observatory, a
station, and home again. Cross the vale on foot or on the red post-bike,
follow the gold dotted route along real roads, bridges and the ford, and
get each keeper to sign.

Off the roads: forty lost stamps, twelve viewpoint cairns, sheep that
scatter, boats on the bay, villagers on their rounds, rain that slows the
lanes, and a day that turns from dawn to a lighthouse-lit dusk.

## Play

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
node serve.ts
```

- Move: WASD or arrow keys · Sprint: Shift
- Post-bike: F mounts or parks it, R whistles it back
- Talk and deliver: E · Atlas map: M · Help: H · Pause: P
- Mouse: click to set a waypoint (the minimap works too), wheel zooms

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.
