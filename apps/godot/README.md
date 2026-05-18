# Crashworld Godot Reset

This folder is the controlled reset for Crashworld in **Godot 4**.

## Active Prototype Direction

The active vertical slice is now **flight-first**.

That means the currently playable path prioritizes:

- one pilot
- one cockpit
- one atmospheric flight space
- low-altitude handling
- canyon threading
- landing rhythm

The old crash-repair slice remains useful as reference and architecture history, but it is no longer the active gameplay target.

For the long-term product and multiplayer architecture direction, also read:

- [docs/crashworld-multiplayer-manifest.md](/Users/am/Documents/CITADEL/docs/crashworld-multiplayer-manifest.md)

It is intentionally narrow:

- one authored room at a time
- one cockpit wake-up
- one stabilization sequence
- one hatch reveal
- no fake exterior breadth until the first room feels expensive

## Open

1. Install **Godot 4.x**
2. Import `/Users/am/Documents/CITADEL/apps/godot/project.godot`
3. Run the main scene

## Current Scope

The project currently includes:

- a `CharacterBody3D` first-person player
- a typed interaction system in [`scripts/interaction_point.gd`](./scripts/interaction_point.gd)
- a thin composition root in [`scripts/main.gd`](./scripts/main.gd)
- a cockpit room builder in [`scripts/builders/cockpit_room_builder.gd`](./scripts/builders/cockpit_room_builder.gd)
- a world-state layer in [`scripts/core/world_state.gd`](./scripts/core/world_state.gd)
- an AI service facade in [`scripts/services/ai_service.gd`](./scripts/services/ai_service.gd)
- a minimal HUD controller in [`scripts/ui/hud_controller.gd`](./scripts/ui/hud_controller.gd)
- small world-AI agents in [`scripts/ai`](./scripts/ai)
- a visual language manifest in [`design/crashworld_visual_language.md`](./design/crashworld_visual_language.md)
- a shared material/style library in [`scripts/world_style.gd`](./scripts/world_style.gd)
- a modular environment kit library in [`scripts/world_kits.gd`](./scripts/world_kits.gd)
- kit structure documentation in [`kits`](./kits)
- material-family documentation in [`materials`](./materials)
- a Godot main scene in [`scenes/main.tscn`](./scenes/main.tscn)
- a player scene in [`scenes/player.tscn`](./scenes/player.tscn)
- a baseline atmospheric environment in [`world/default_environment.tres`](./world/default_environment.tres)

## Intent

This is not meant to prove feature breadth.

It is meant to prove:

- authored space
- emotional pacing
- tactile repair
- first-person presence
- environmental composition
- ship attachment
- atmospheric return pressure

## Runtime Structure

The Godot runtime is now split by responsibility:

- `main.gd`: scene bootstrap, signal wiring, phase transitions, and high-level orchestration only
- `core/world_state.gd`: persistent slice state and AI-friendly snapshot data
- `services/session_service.gd`: session mode, peer roles, and authority ownership
- `services/player_registry.gd`: spawned player actors and local-player lookup
- `builders/cockpit_room_builder.gd`: authored room construction and interaction placement
- `services/ai_service.gd`: access point for the small AI agents and their shared memory
- `ai/*.gd`: small independent agents that reason over world snapshots
- `ui/hud_controller.gd`: the tiny amount of UI still allowed in the slice

If a new room or system needs scene geometry, it belongs in a builder.
If it needs persistent state, it belongs in `world_state.gd`.
If it needs AI-driven behavior, it should go through `ai_service.gd`, not straight through `main.gd`.
If it needs player ownership, authority, or spawning rules, it should go through `session_service.gd` and `player_registry.gd`, never through a hardcoded `$Player`.

## Coop-First Rule

This project is no longer allowed to assume a single player actor.

- `main.tscn` owns a `Players` root, not a baked-in `Player`
- players are spawned from `scenes/player.tscn` through the session layer
- `world_state.gd` tracks per-peer runtime data
- HUD is rendered from the local player, but world logic remains session-aware
- the current mode is `LOCAL_HOST`, which is intentionally the same ownership model a future coop host will use

That means the solo slice is now just the first configuration of a multiplayer-ready runtime, not a different architecture.

## Visual System Workflow

Build in this order:

1. define the space in [`design/crashworld_visual_language.md`](./design/crashworld_visual_language.md)
2. choose from the modular kits in [`kits`](./kits)
3. stay inside the shared material families from [`scripts/world_style.gd`](./scripts/world_style.gd)
4. author one strong setpiece before expanding scope

The project should move toward **playable concept art**, not feature-heavy generic survival scenes.

## Next Pass

The next real production step is not more mechanics. It is:

- hero cockpit meshes
- proper materials and decals
- audio assets
- particles and volumetrics
- hand/tool animation
- then, only after the cockpit holds up, a second authored room
