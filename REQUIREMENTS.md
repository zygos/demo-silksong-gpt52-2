# Silksong-Inspired Metroidvania Demo — Requirements

Date: 2025-12-15

## Goals
- Build a polished in-browser 2D metroidvania vertical slice inspired by Hollow Knight: Silksong.
- Primary focus: movement feel, combat juice, and a small interconnected world slice.

## Platform & Tech
- Runs entirely in the browser (Chrome/Firefox/Safari).
- Target 60 FPS.
- Use a lightweight 2D engine.
- TypeScript preferred.
- Total download ideally < 25 MB.

## Scope (Content)
- 30–60 minutes of content.
- One small interconnected map: 8–12 rooms.
- One checkpoint hub.
- One gated path.
- One traversal/combat ability.
- One boss.
- Save progress via localStorage:
  - Last checkpoint / respawn location.
  - Ability unlock flag.

## Player (Feel is Critical)
Movement requirements:
- Fast, responsive movement.
- Run acceleration.
- Variable jump height.
- Coyote time.
- Jump buffer.
- Wall cling.
- Wall jump.
- Air control.
- Short dash.

Combat requirements:
- Directional melee attack.
- Air attacks allowed.
- On damage: brief invulnerability and knockback.

Tuning:
- Central config for movement/combat values (single source of truth).

## Combat & Enemies
- Two basic enemy types:
  - Melee.
  - Ranged.
- One tougher elite.
- One boss:
  - 3–4 telegraphed attacks.
  - Faster second phase.
- AI implemented as simple state machines.

## World & Systems
- Tilemap-based levels authored in Tiled.
- Solid tiles.
- One-way platforms.
- Hazards.
- Doors.
- Camera bounds.
- Smooth room transitions.
- Camera follow + camera shake.
- Object pooling for projectiles/particles.

## Presentation
- Minimal HUD:
  - Health.
  - Ability cooldown/energy.
  - Currency.
- Pause menu.
- End screen.
- Strong combat juice:
  - Hit flash.
  - Light hitstop.
  - Particles.
  - Dash trails.
  - Screen shake.
- Audio:
  - One exploration track.
  - One boss track.
  - Core SFX.

## Out of Scope
- Inventory systems.
- NPC quests.
- Multiple biomes/bosses.
- Procedural generation.
