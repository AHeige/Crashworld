# Crashworld Multiplayer Manifest

## Purpose

This document defines the long-term product and architecture direction for Crashworld.

It exists to prevent the project from collapsing back into:

- isolated prototypes
- single-player-only assumptions
- feature-first survival sludge
- atmosphere without systems
- systems without fantasy

Crashworld must be built from now on as a **coop-first, persistent, spacefaring survival world** where:

- the ship matters
- the crew matters
- the planet matters
- the void matters
- lightweight AI agents can participate in the same world logic as players

Single-player is allowed only as **local-host mode of the same game architecture**.
It is not a separate product and must never require a separate runtime model.

## The Core Fantasy

Crashworld is about a crew of survivors rebuilding mobility, understanding a hostile world, and eventually reclaiming agency across planetary and orbital space.

The player fantasy is not:

- chosen hero
- arena fighter
- loot goblin
- abstract base manager

The player fantasy is:

- engineer
- mechanic
- scavenger
- pilot
- systems operator
- survivor under pressure

The emotional arc is:

1. wake up inside a broken ship
2. stabilize what is left
3. establish the ship as shelter and workshop
4. explore outward into danger and mystery
5. rebuild capability
6. return to space
7. survive larger conflicts in atmosphere, orbit, and deep space

## Product Pillars

### 1. Coop-first by design

Every feature must assume multiple humans may inhabit the same world.

That means:

- shared ship state
- shared world consequences
- role specialization without class lock
- drop-in/drop-out support
- host-authoritative progression
- tasks that become more interesting with multiple people

### 2. Ship as home

The ship is not just a spawn point.

It is:

- shelter
- workshop
- storage spine
- mission planner
- repair puzzle
- mobility platform
- emotional anchor

If the ship does not feel worth saving, the game has failed.

### 3. Exploration as authored mystery

The world must invite slow discovery through:

- silhouettes
- weather
- environmental storytelling
- systems traces
- ruins
- signals
- machine behavior

Not through:

- icon spam
- objective arrows
- Ubisoft map clearing

### 4. Engineering as real play

Repair, fabrication, rerouting, salvage, and system diagnosis are not side mechanics.
They are core verbs.

Players should solve problems by:

- replacing parts
- restoring lines
- fabricating missing modules
- patching structural damage
- tuning loadout for biome or mission
- making field repairs under pressure

### 5. Space is a destination, not a menu transition

The long-term game must grow from:

- interior ship spaces
- exterior crash-site and planet traversal
- atmospheric flight
- orbital navigation
- space encounters and battles

The player should feel the ship evolve from wreck to vessel.

## World Structure

Crashworld should be designed as a layered world, not a flat map.

### Layer 1: Interior

- cockpit
- airlocks
- engineering decks
- fabrication bays
- storage and life support
- bridge / sensor spaces

This layer supports:

- repair
- shelter
- social downtime
- planning
- defense under breach

### Layer 2: Local Exterior

- crash sites
- planetary shelters
- industrial ruins
- machine fields
- traversal routes
- salvage zones

This layer supports:

- exploration
- salvage
- tactical survival
- weather pressure
- return-to-ship loops

### Layer 3: Regional Planetary World

- multiple biomes
- ancient structures
- high-risk anomaly zones
- mission arcs tied to capability upgrades

This layer supports:

- longer expeditions
- vehicle extension
- logistics
- shared goals for a crew

### Layer 4: Atmosphere and Orbit

- ascent
- orbital insertion
- debris fields
- derelict stations
- hostile intercepts
- fuel, heat, and system management

This layer supports:

- navigation
- reconnaissance
- transit risk
- ship-to-ship tension

### Layer 5: Spacefaring Campaign

- interregional movement
- fleet-scale threats
- convoy runs
- rescue / extraction missions
- high-stakes ship battles

This layer must feel like the natural consequence of rebuilding the wreck, not a separate game stapled on later.

## Multiplayer Architecture Principles

### Canonical rule

There is one world simulation model.

- solo = local host session
- coop host = the same authority model with remote peers
- dedicated server later = same world contracts, different deployment

No feature may be designed in a way that requires a separate “single-player implementation.”

### Authority model

The world must be host-authoritative from the beginning.

The host owns:

- world state
- ship subsystem state
- AI agent state
- crafting results
- build placement validity
- damage and repair outcomes
- encounter state
- progression flags

Clients own:

- local input
- camera
- presentation prediction where safe
- ephemeral local feedback

### State model

The world should be split into explicit simulation domains:

- session state
- player state
- ship state
- structure/build state
- inventory and salvage state
- biome and hazard state
- AI agent state
- encounter state
- mission / signal state

These should be serializable, replayable where useful, and safe to replicate.

### Persistence model

Persistence must support:

- shared ship progression
- world discovery state
- crafted modules
- installed ship upgrades
- placed structures and repairs
- AI memory where relevant
- per-player inventory/loadout state

Persistence should be versioned and migration-aware early.

## Lightweight AI Agents

AI agents are not a gimmick layer.
They are a simulation tool.

They should be lightweight, bounded, and legible.

### What “lightweight” means

AI agents must:

- operate on explicit world snapshots
- have clear roles
- run on predictable budgets
- degrade gracefully
- avoid heavy freeform generation at runtime
- be testable
- be replaceable

They should not require cloud inference to make the core game work.

### Agent categories

#### 1. World agents

Non-embodied or lightly embodied agents that shape atmosphere and events.

Examples:

- storm pressure driver
- signal interpreter
- ship systems monitor
- machine network watcher
- anomaly pulse scheduler

These agents manipulate:

- lighting
- weather escalation
- encounter pressure
- signal behavior
- ambient hinting
- machine awareness

#### 2. Utility ship agents

Agents that participate in crew life and ship function.

Examples:

- maintenance drone
- cargo sorter
- hull inspection bot
- repair assistant
- fabricator supervisor

These should feel like real tools in the world, not menu abstractions.

#### 3. Hostile or ambiguous machine agents

Agents that drive ancient systems, sentries, patrols, or adaptive ruins.

They should create:

- suspicion
- response
- pursuit
- territorial behavior
- system counterplay

#### 4. Crew-support agents

Later, players may delegate bounded tasks to crew-adjacent AI systems.

Examples:

- scan this ruin
- reroute power to bay two
- keep the turret cold until I call
- hold fabrication queue until we return

These must always be bounded by real simulation constraints.

### Rules for AI participation

AI may help create wonder and complexity.
AI must never dissolve clarity.

Therefore:

- AI cannot invent arbitrary lore at runtime
- AI cannot fabricate fake world state
- AI cannot override authored progression logic
- AI cannot bypass resource, distance, or system constraints
- AI should communicate through diegetic world channels whenever possible

## Building, Crafting, and Ship Growth

Crafting must serve mobility and survival, not treadmill accumulation.

### Acceptable crafting

- hull patch kits
- cable harnesses
- sealed manifolds
- battery modules
- coolant assemblies
- scanner upgrades
- suit filters
- structural braces
- thruster parts
- sensor packages
- ammunition or charges for specific tools

### Unacceptable crafting

- endless low-value item clutter
- rarity-tier loot nonsense
- dozens of useless intermediate materials
- generic survival-crafting grind

### Building philosophy

Building should be constrained, physical, and meaningful.

Early on, building means:

- patching the ship
- bolting in modules
- routing cables and pipes
- installing frames
- restoring sealed spaces

Later, building may expand to:

- forward outposts
- relay anchors
- repair pads
- orbital staging modules

But the ship remains the primary home.

## Combat and Space Battles

Space combat should emerge from ship condition, crew coordination, and system stress.

It must not become a detached arcade shooter.

### Space battles should emphasize

- damage control
- sensor ambiguity
- power routing
- heat and signature management
- subsystem targeting
- crew role pressure
- hull breach consequences
- repair under fire

### In-ship combat loops during battle

During a fight, players should be doing things like:

- manning a turret
- rerouting shields or thermal load
- sealing a breach
- swapping a failed capacitor
- relaying contacts
- extinguishing internal fires
- launching a drone
- stabilizing a damaged engine

The most memorable battles should feel like:

“We kept the ship alive by improvising together.”

## Scale Strategy

The project must scale by capability, not by content explosion.

### Correct scaling

- one room
- one ship deck
- one crash perimeter
- one local biome
- one region
- one atmosphere/orbit loop
- one meaningful space encounter

### Incorrect scaling

- procedural sprawl first
- huge empty planets
- massive crafting tree before ship identity
- dozens of enemies before one good encounter

## Clean Code Rules for the Project

### 1. No hardcoded single-player assumptions

Forbidden:

- direct dependence on one baked-in player node
- gameplay rules that only work for one actor
- save formats that cannot represent multiple peers

### 2. Logic layers over scene hacks

Simulation belongs in clear services and state objects.

- session service
- player registry
- world state
- AI service
- room / biome builders

### 3. Builders for place, services for logic

If code creates geometry or authored spaces, it belongs in a builder.
If code owns persistent logic, it belongs in a service or state layer.

### 4. AI must be reachable through one facade

Gameplay code should not know specific agent files unless it is agent-specific work.
Most systems should go through the AI service and shared world snapshot contracts.

### 5. Host-authoritative progression only

Crafting, repair, building, and combat outcomes must resolve through authority.

## Near-Term Implementation Path

### Phase 1

- finish the cockpit room as a real coop-capable starting space
- support multiple player actors in the same room
- keep one authority model
- make interactions safe for shared use

### Phase 2

- add room two: airlock / threshold
- introduce first shared repair task requiring coordination
- begin replicated ship subsystem state

### Phase 3

- add local exterior
- introduce shared salvage loop
- add one embodied utility AI or maintenance drone

### Phase 4

- add first build/fabrication workflow tied to ship recovery
- add mission signal that pulls crew outward

### Phase 5

- add vehicle/atmospheric transition
- prepare architecture for orbital travel and future ship combat

## Non-Negotiable Manifest Rules

Crashworld must be:

- coop-first
- host-authoritative
- ship-centered
- atmosphere-driven
- scalable by capability
- AI-augmented, not AI-dependent
- mechanically grounded
- emotionally memorable

Crashworld must not become:

- a generic crafting sandbox
- a single-player prototype with multiplayer taped on
- a lore blob
- a UI game
- an AI gimmick demo
- a content treadmill

## Final Standard

The project is on the right track only if future players can say:

- “The ship felt like ours.”
- “The world felt real before we arrived.”
- “The storm, machines, and ship systems all felt alive.”
- “Repairing, exploring, and fighting all belonged to the same world.”
- “We survived because we coordinated, improvised, and kept the ship alive.”
