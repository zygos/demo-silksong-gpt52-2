# Silksong Vertical Slice (Prototype)

## Run
- `npm install`
- `npm run dev`

## Controls
- Move: Arrow keys
- Jump: Space
- Dash: Shift (cooldown bar under HP)
- Attack (stub): J
- Enter door: Up
- Pause: ESC
- Reset to last checkpoint: R
- Clear save: Shift+C

## Progression
- Start in the hub.
- Explore to find the **Thread Dash** pickup (upgrades dash + unlocks a gated door).
- Doors show a hint at the bottom of the screen when you stand in them.

## Notes
- Rooms are generated via `scripts/gen-maps.mjs` into `public/assets/maps/`.
- Run `npm run gen:maps` to regenerate after editing the generator.
