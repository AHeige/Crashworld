import {
  type ActiveInteractionState,
  clamp,
  crashworldBiome,
  crashworldInteractions,
  defaultFlags,
  defaultSubsystems,
  distance,
  findInteractionById,
  id,
  insideRect,
  lerp,
  normalize,
  pointWithinZones,
  type AudioState,
  type BiomeDefinition,
  type ClientIntent,
  type EncounterState,
  type EventView,
  type GamePhase,
  type GuidanceCue,
  type HazardState,
  type InteractionHint,
  type InteractionTarget,
  type PlayerState,
  type SaveGame,
  type ServerEvent,
  type ShipState,
  type ShipSubsystemState,
  type ToolId,
  type Vec2,
  type WorldFlags,
  type WorldSnapshot,
  type WorldState
} from "../../../packages/shared/src";

const TICK_RATE = 20;
const TICK_MS = 1000 / TICK_RATE;
const PLAYER_SPEED = 155;
const INTERACT_RANGE = 110;
const TOOL_RANGE = 105;
const TOOL_ARC = 0.78;
const HATCH_BLOCKER = { x: 642, y: 552, width: 58, height: 106 };
const MACHINE_ATTACK_RANGE = 190;
const MACHINE_MOVE_SPEED = 58;
const MACHINE_AGGRO_RADIUS = 260;
const MACHINE_HIT_DAMAGE = 10;
const TOOL_COOLDOWN_MS = 420;
const STORM_DAMAGE_PER_SEC = 2.6;
const EXTERIOR_POWER_DRAIN_PER_SEC = 3.8;
const INTERIOR_POWER_DRAIN_PER_SEC = 0.35;
const INTERACTION_DURATIONS_MS: Record<string, number> = {
  "cable-burn": 900,
  "coolant-manifold": 1300,
  "aux-breaker": 850,
  "battery-cradle": 1200,
  "cockpit-hatch": 2200,
  "relay-core": 1800,
  "fabricator-bench": 1600,
  "field-save": 700
};

interface ConnectionState {
  id: string;
  name: string;
  role: "player" | "observer";
}

interface RuntimeState {
  connections: Map<string, ConnectionState>;
  world: WorldState;
  events: ServerEvent[];
  moveInput: Vec2;
  savedGame: SaveGame | null;
  lastToolUseAt: number;
  lastMachineAttackAt: number;
  activeInteraction: {
    id: string;
    startedAt: number;
    endsAt: number;
  } | null;
  playerConnectionId: string | null;
}

const interiorGuidance: GuidanceCue[] = [
  {
    id: "wake",
    source: "ai",
    title: "Wake",
    body: "Cognitive recovery unstable. Kill the arcing cable before it kills the chair."
  },
  {
    id: "coolant",
    source: "ai",
    title: "Stabilize",
    body: "Contain the coolant leak. The cabin is bleeding heat and visibility."
  },
  {
    id: "breaker",
    source: "ai",
    title: "Power",
    body: "Reset the auxiliary breaker and wake the emergency cell."
  },
  {
    id: "hatch",
    source: "ai",
    title: "Exit",
    body: "Cabin survivability restored. Crank the hatch before the basin buries you."
  }
];

const phaseObjective = (world: WorldState): string => {
  if (!world.flags.cutPowerCable) return "Sever the burning cable.";
  if (!world.flags.sealedCoolant) return "Seal the coolant leak.";
  if (!world.flags.breakerReset) return "Reset the auxiliary breaker.";
  if (!world.flags.batteryRestarted) return "Restart the auxiliary battery.";
  if (!world.flags.hatchUnsealed) return "Crank open the hatch.";
  if (!world.flags.firstExteriorStep) return "Step out of the wreck and assess the basin.";
  if (!world.flags.relayCoreRecovered) return "Reach the broken relay spur and recover its core.";
  if (!world.flags.fabricatorInstalled) return "Return the relay core to the fabricator bench.";
  return "Shelter holds for now. A deeper signal is waiting beyond the basin.";
};

const ambientSubtitleForWorld = (world: WorldState): string => {
  if (!world.flags.firstExteriorStep) {
    return "Wind howls through torn seals. Weak utility lights struggle against red emergency spill.";
  }
  if (!world.flags.relayCoreRecovered) {
    return "Ash skates across the hull. Somewhere outside, old machinery answers the storm.";
  }
  if (!world.flags.fabricatorInstalled) {
    return "The relay core is warm in your hands. Something behind you is still awake.";
  }
  return "The bench hums alive. Through the static, a distant repeating signal survives.";
};

const createPlayer = (name: string): PlayerState => ({
  name,
  position: { x: 392, y: 618 },
  yaw: -2.38,
  pitch: -0.1,
  health: 100,
  suitIntegrity: 100,
  suitPower: 76,
  exposure: 0,
  sheltered: "cockpit",
  equippedTool: "hands",
  tools: [
    { id: "hands", label: "Hands", durability: 1, unlocked: true, ammo: 0 },
    { id: "arc_cutter", label: "Arc cutter", durability: 100, unlocked: true, ammo: 0 },
    { id: "impact_driver", label: "Impact driver", durability: 100, unlocked: true, ammo: 0 },
    { id: "pulse_emitter", label: "Pulse emitter", durability: 100, unlocked: false, ammo: 0 }
  ],
  carriedPartId: null,
  alive: true
});

const createShip = (): ShipState => ({
  hullStress: 0.82,
  hatchOpen: false,
  emergencyPowerOnline: false,
  lifeSupportStable: false,
  fabricatorOnline: false,
  commsOnline: false,
  homeComfort: 0.18
});

const createHazard = (): HazardState => ({
  ashIntensity: 0.68,
  electricalActivity: 0.71,
  visibility: 0.38,
  wind: 0.74,
  temperature: -0.22,
  stormPulse: 0
});

const createEncounters = (): EncounterState[] => [
  {
    id: "relay-sentry",
    name: "Relay sentry",
    kind: "sentry",
    position: { x: 1986, y: 470 },
    facing: Math.PI,
    home: { x: 1986, y: 470 },
    state: "dormant",
    health: 34,
    stunMs: 0,
    aggroRadius: MACHINE_AGGRO_RADIUS,
    weakPointOpen: true,
    awareness: 0,
    active: false
  }
];

const defaultWorld = (name: string): WorldState => ({
  tick: 0,
  now: 0,
  phase: "crash_wake",
  biome: crashworldBiome,
  player: createPlayer(name),
  ship: createShip(),
  subsystems: defaultSubsystems(),
  hazard: createHazard(),
  encounters: createEncounters(),
  interactions: crashworldInteractions,
  guidance: interiorGuidance[0],
  discovery: {
    interiorStabilized: false,
    firstExteriorStep: false,
    relaySiteFound: false,
    relayCoreRecovered: false,
    fabricatorInstalled: false,
    machineDefeated: false
  },
  flags: defaultFlags(),
  nearestInteractionId: "cable-burn",
  activeThreatId: null,
  objectiveLabel: "Sever the burning cable.",
  canSave: true,
  ambientSubtitle: "Wind howls through torn seals. Weak utility lights struggle against red emergency spill."
});

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const shelterStateFor = (position: Vec2, biome: BiomeDefinition, hatchOpen: boolean): PlayerState["sheltered"] => {
  if (insideRect(position, biome.shipInterior)) {
    return hatchOpen ? "ship" : "cockpit";
  }
  if (pointWithinZones(position, biome.shelterZones)) {
    return "ship";
  }
  if (insideRect(position, biome.crashSite)) {
    return "field";
  }
  return "exposed";
};

const hasLineOfUse = (player: PlayerState, target: Vec2, radius = INTERACT_RANGE): boolean => {
  if (distance(player.position, target) > radius) {
    return false;
  }

  const desired = Math.atan2(target.y - player.position.y, target.x - player.position.x);
  const delta = normalizeAngle(desired - player.yaw);
  return Math.abs(delta) <= TOOL_ARC;
};

const normalizeAngle = (angle: number): number => {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
};

const activeInteractions = (world: WorldState): InteractionTarget[] =>
  world.interactions.filter((interaction) => {
    if (!interaction.activePhases.includes(world.phase)) {
      return false;
    }
    if (interaction.autoDisable && world.flags[interaction.resultFlag as keyof WorldFlags]) {
      return false;
    }
    if (interaction.id === "cockpit-hatch" && !allInteriorRepairsCompleted(world.flags)) {
      return false;
    }
    if (interaction.id === "relay-core" && world.phase === "first_exit") {
      return false;
    }
    if (interaction.id === "fabricator-bench" && !world.player.carriedPartId) {
      return false;
    }
    return true;
  });

const nearestInteraction = (world: WorldState): InteractionHint | null => {
  const candidates = activeInteractions(world)
    .map((interaction) => ({
      interaction,
      dist: distance(world.player.position, interaction.position)
    }))
    .filter(({ interaction, dist }) => dist <= INTERACT_RANGE && hasLineOfUse(world.player, interaction.position, INTERACT_RANGE));

  if (!candidates.length) {
    return null;
  }

  candidates.sort((a, b) => a.dist - b.dist);
  const best = candidates[0];
  return {
    id: best.interaction.id,
    label: best.interaction.label,
    prompt: best.interaction.prompt,
    detail: best.interaction.detail,
    distance: best.dist
  };
};

const pushEvent = (runtime: RuntimeState, type: ServerEvent["type"], label: string, cue?: ServerEvent["cue"]): void => {
  runtime.events.push({
    id: id("event"),
    at: runtime.world.now,
    type,
    label,
    cue
  });

  if (runtime.events.length > 80) {
    runtime.events.splice(0, runtime.events.length - 80);
  }
};

const setGuidance = (world: WorldState): void => {
  if (!world.flags.cutPowerCable) {
    world.guidance = interiorGuidance[0];
  } else if (!world.flags.sealedCoolant) {
    world.guidance = interiorGuidance[1];
  } else if (!world.flags.breakerReset || !world.flags.batteryRestarted) {
    world.guidance = interiorGuidance[2];
  } else if (!world.flags.hatchUnsealed) {
    world.guidance = interiorGuidance[3];
  } else if (!world.flags.firstExteriorStep) {
    world.guidance = {
      id: "outside",
      source: "ai",
      title: "Outside",
      body: "Stay oriented on the hull. The relay spur to the east may still hold a clean regulator."
    };
  } else if (!world.flags.relayCoreRecovered) {
    world.guidance = {
      id: "relay",
      source: "environment",
      title: "Signal trace",
      body: "The dead relay is carrying a faint regular pulse through the ash. Follow it."
    };
  } else if (!world.flags.fabricatorInstalled) {
    world.guidance = {
      id: "return",
      source: "ai",
      title: "Return",
      body: "Bring that regulator back. The bench is our first real chance to rebuild."
    };
  } else {
    world.guidance = {
      id: "hook",
      source: "ai",
      title: "Beyond",
      body: "Fabricator online. A deeper repeating signal survives beyond the basin wall."
    };
  }
}

export const allInteriorRepairsCompleted = (flags: WorldFlags): boolean =>
  flags.cutPowerCable && flags.sealedCoolant && flags.breakerReset && flags.batteryRestarted;

export const moveAllowed = (position: Vec2, world: WorldState): boolean => {
  if (!pointWithinZones(position, world.biome.walkableZones)) {
    return false;
  }

  if (!world.ship.hatchOpen && insideRect(position, HATCH_BLOCKER)) {
    return false;
  }

  return true;
};

const toolById = (player: PlayerState, toolId: ToolId) => player.tools.find((tool) => tool.id === toolId);

const refreshSubsystems = (world: WorldState): void => {
  for (const subsystem of world.subsystems) {
    if (subsystem.id === "emergency_power") {
      subsystem.status = world.ship.emergencyPowerOnline ? "online" : "damaged";
    }
    if (subsystem.id === "life_support") {
      subsystem.status = world.ship.lifeSupportStable ? "online" : "damaged";
    }
    if (subsystem.id === "fabricator") {
      subsystem.status = world.ship.fabricatorOnline ? "online" : "offline";
    }
    if (subsystem.id === "comms") {
      subsystem.status = world.ship.commsOnline ? "online" : "offline";
    }
  }
};

const buildActiveInteraction = (runtime: RuntimeState): ActiveInteractionState | null => {
  if (!runtime.activeInteraction) {
    return null;
  }
  const interaction = findInteractionById(runtime.activeInteraction.id);
  if (!interaction) {
    return null;
  }

  return {
    id: interaction.id,
    label: interaction.label,
    prompt: interaction.prompt,
    detail: interaction.detail,
    progress: clamp(
      (runtime.world.now - runtime.activeInteraction.startedAt) /
        (runtime.activeInteraction.endsAt - runtime.activeInteraction.startedAt),
      0,
      1
    )
  };
};

const beginInteraction = (runtime: RuntimeState, interaction: InteractionTarget): void => {
  const duration = INTERACTION_DURATIONS_MS[interaction.id] ?? 900;
  runtime.activeInteraction = {
    id: interaction.id,
    startedAt: runtime.world.now,
    endsAt: runtime.world.now + duration
  };
};

const applyInteraction = (runtime: RuntimeState, interaction: InteractionTarget): void => {
  const world = runtime.world;
  const flags = world.flags;

  if (interaction.id === "cable-burn") {
    flags.cutPowerCable = true;
    world.ship.hullStress = 0.68;
    world.player.suitIntegrity = clamp(world.player.suitIntegrity - 4, 0, 100);
    pushEvent(runtime, "interaction", "You sever the burning cable and the cabin stops spitting arcs.", "cut");
  } else if (interaction.id === "coolant-manifold") {
    flags.sealedCoolant = true;
    world.ship.homeComfort = 0.28;
    pushEvent(runtime, "interaction", "The coolant leak closes under your hands. The vapor begins to thin.", "coolant");
  } else if (interaction.id === "aux-breaker") {
    flags.breakerReset = true;
    world.ship.emergencyPowerOnline = true;
    refreshSubsystems(world);
    pushEvent(runtime, "subsystem_online", "Auxiliary breaker resets. Weak white utility lights return.", "breaker");
  } else if (interaction.id === "battery-cradle") {
    flags.batteryRestarted = true;
    world.ship.lifeSupportStable = true;
    world.player.suitPower = clamp(world.player.suitPower + 12, 0, 100);
    world.ship.homeComfort = 0.44;
    refreshSubsystems(world);
    pushEvent(runtime, "subsystem_online", "The emergency cell kicks awake and life support steadies.", "battery");
  } else if (interaction.id === "cockpit-hatch") {
    flags.hatchUnsealed = true;
    world.ship.hatchOpen = true;
    world.phase = "first_exit";
    world.player.yaw = -0.06;
    world.player.pitch = -0.02;
    pushEvent(runtime, "phase_changed", "The hatch grinds open. Ash and cold air flood the cabin.", "hatch");
    runtime.savedGame = serializeSave(world, "Hatch opened");
    pushEvent(runtime, "save", "Suit log mirrored to the black box.", "save");
  } else if (interaction.id === "relay-core") {
    flags.relayCoreRecovered = true;
    world.discovery.relayCoreRecovered = true;
    world.player.carriedPartId = "relay-core";
    world.phase = "return_repair";
    world.flags.machineAwakened = true;
    pushEvent(runtime, "interaction", "You wrench the relay core free. Something old wakes up around you.", "warning");
    runtime.savedGame = serializeSave(world, "Relay core recovered");
    pushEvent(runtime, "save", "Suit log mirrored to the black box.", "save");
  } else if (interaction.id === "fabricator-bench") {
    flags.fabricatorInstalled = true;
    world.discovery.fabricatorInstalled = true;
    world.player.carriedPartId = null;
    world.ship.fabricatorOnline = true;
    world.ship.homeComfort = 0.64;
    const pulse = toolById(world.player, "pulse_emitter");
    if (pulse) {
      pulse.unlocked = true;
      pulse.ammo = 2;
    }
    refreshSubsystems(world);
    world.phase = "freeplay";
    pushEvent(runtime, "subsystem_online", "The fabricator bench hums to life under clean power.", "repair_online");
    if (!flags.signalHookTriggered) {
      flags.signalHookTriggered = true;
      world.ship.commsOnline = true;
      refreshSubsystems(world);
      pushEvent(runtime, "guidance", "A deeper repeating signal cuts through the static somewhere beyond the basin.", "signal_hook");
    }
    runtime.savedGame = serializeSave(world, "Fabricator restored");
    pushEvent(runtime, "save", "Suit log mirrored to the black box.", "save");
  } else if (interaction.id === "field-save") {
    runtime.savedGame = serializeSave(world, "Manual suit sync");
    pushEvent(runtime, "save", "Suit log mirrored to the black box.", "save");
  }

  world.discovery.interiorStabilized = allInteriorRepairsCompleted(flags);
  setGuidance(world);
};

const updatePlayerShelter = (world: WorldState): void => {
  world.player.sheltered = shelterStateFor(world.player.position, world.biome, world.ship.hatchOpen);
};

const applyHazards = (world: WorldState): void => {
  const sheltered = world.player.sheltered;
  const outside = sheltered === "field" || sheltered === "exposed";
  const stormFactor = outside ? 1 : 0.18;
  const electricalBase = world.flags.firstExteriorStep ? 0.52 : 0.72;
  world.hazard.stormPulse = (Math.sin(world.now / 1200) + 1) * 0.5;
  world.hazard.ashIntensity = lerp(world.hazard.ashIntensity, outside ? 0.82 : 0.42, 0.02);
  world.hazard.electricalActivity = lerp(world.hazard.electricalActivity, electricalBase + world.hazard.stormPulse * 0.12, 0.02);
  world.hazard.visibility = outside ? 0.3 - world.hazard.stormPulse * 0.06 : 0.76;
  world.hazard.wind = outside ? 0.78 : 0.24;

  const suitDrain = (outside ? EXTERIOR_POWER_DRAIN_PER_SEC : INTERIOR_POWER_DRAIN_PER_SEC) * (TICK_MS / 1000);
  world.player.suitPower = clamp(world.player.suitPower - suitDrain, 0, 100);
  world.player.exposure = clamp(world.player.exposure + stormFactor * 1.25 * (TICK_MS / 1000), 0, 100);

  if (world.player.suitPower <= 0 && outside) {
    world.player.health = clamp(world.player.health - STORM_DAMAGE_PER_SEC * (TICK_MS / 1000), 0, 100);
  }

  if (sheltered === "cockpit" || sheltered === "ship") {
    world.player.exposure = clamp(world.player.exposure - 3.2 * (TICK_MS / 1000), 0, 100);
  }

  if (world.player.health <= 0) {
    world.player.alive = false;
  }
};

const nearestEncounter = (world: WorldState): EncounterState | null => {
  let best: EncounterState | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const encounter of world.encounters) {
    if (encounter.state === "disabled") {
      continue;
    }
    const dist = distance(world.player.position, encounter.position);
    if (dist < bestDist) {
      best = encounter;
      bestDist = dist;
    }
  }
  return best;
};

const hurtPlayer = (runtime: RuntimeState, amount: number, label: string): void => {
  const player = runtime.world.player;
  player.health = clamp(player.health - amount, 0, 100);
  player.suitIntegrity = clamp(player.suitIntegrity - amount * 0.85, 0, 100);
  if (player.health <= 0) {
    player.alive = false;
  }
  pushEvent(runtime, "player_damaged", label, "machine_hit");
};

const updateEncounters = (runtime: RuntimeState): void => {
  const world = runtime.world;
  world.activeThreatId = null;

  for (const encounter of world.encounters) {
    if (!world.flags.machineAwakened && distance(world.player.position, encounter.position) <= 170) {
      world.flags.machineAwakened = true;
    }
    if (world.flags.machineAwakened && encounter.state === "dormant") {
      encounter.state = "alert";
      encounter.active = true;
      pushEvent(runtime, "encounter_changed", "Ancient machinery wakes near the relay spur.", "machine_alert");
    }

    if (encounter.state === "disabled") {
      continue;
    }

    if (encounter.stunMs > 0) {
      encounter.stunMs = Math.max(0, encounter.stunMs - TICK_MS);
      encounter.state = encounter.stunMs > 0 ? "stunned" : "alert";
      continue;
    }

    const toPlayer = {
      x: world.player.position.x - encounter.position.x,
      y: world.player.position.y - encounter.position.y
    };
    const dist = Math.hypot(toPlayer.x, toPlayer.y);
    if (dist <= encounter.aggroRadius || world.flags.relayCoreRecovered) {
      encounter.awareness = clamp(encounter.awareness + 0.04, 0, 1);
      encounter.state = "alert";
      world.activeThreatId = encounter.id;
      const dir = normalize(toPlayer);
      encounter.facing = Math.atan2(dir.y, dir.x);
      if (dist > 110) {
        const next = {
          x: encounter.position.x + dir.x * MACHINE_MOVE_SPEED * (TICK_MS / 1000),
          y: encounter.position.y + dir.y * MACHINE_MOVE_SPEED * (TICK_MS / 1000)
        };
        if (pointWithinZones(next, world.biome.walkableZones)) {
          encounter.position = next;
        }
      }
      if (dist <= MACHINE_ATTACK_RANGE && world.now - runtime.lastMachineAttackAt > 1400) {
        runtime.lastMachineAttackAt = world.now;
        hurtPlayer(runtime, MACHINE_HIT_DAMAGE, "An electrical burst hammers your suit and rattles your vision.");
      }
    } else if (encounter.awareness > 0) {
      encounter.awareness = clamp(encounter.awareness - 0.02, 0, 1);
      encounter.state = encounter.awareness > 0.1 ? "searching" : "dormant";
      if (encounter.state === "dormant") {
        encounter.position = {
          x: lerp(encounter.position.x, encounter.home.x, 0.03),
          y: lerp(encounter.position.y, encounter.home.y, 0.03)
        };
      }
    }
  }
};

const applyToolUse = (runtime: RuntimeState): void => {
  const world = runtime.world;
  if (world.now - runtime.lastToolUseAt < TOOL_COOLDOWN_MS || !world.player.alive) {
    return;
  }
  runtime.lastToolUseAt = world.now;

  const tool = toolById(world.player, world.player.equippedTool);
  if (!tool || !tool.unlocked) {
    return;
  }

  const encounter = nearestEncounter(world);
  if (!encounter || encounter.state === "disabled") {
    return;
  }
  if (!hasLineOfUse(world.player, encounter.position, TOOL_RANGE)) {
    return;
  }

  if (tool.id === "pulse_emitter" && tool.ammo > 0) {
    tool.ammo -= 1;
    encounter.stunMs = 4_000;
    encounter.state = "stunned";
    pushEvent(runtime, "encounter_changed", "The pulse emitter cracks the machine into a stunned halt.", "machine_hit");
    return;
  }

  const damage = tool.id === "impact_driver" ? 18 : tool.id === "arc_cutter" ? 12 : 4;
  encounter.health = clamp(encounter.health - damage, 0, 34);
  pushEvent(runtime, "encounter_changed", "Your tool bites into old armor and showers the ash with sparks.", "machine_hit");
  if (encounter.health <= 0) {
    encounter.state = "disabled";
    world.discovery.machineDefeated = true;
    pushEvent(runtime, "encounter_changed", "The ancient machine collapses into the ash and goes still.", "repair_online");
  }
};

const updatePhase = (runtime: RuntimeState): void => {
  const world = runtime.world;
  if (world.phase === "crash_wake" && allInteriorRepairsCompleted(world.flags)) {
    world.phase = "interior_repair";
    pushEvent(runtime, "phase_changed", "Cabin systems stabilize enough to think and move.", "repair_online");
  }

  if (world.phase === "first_exit" && world.player.sheltered !== "cockpit" && world.player.sheltered !== "ship") {
    world.flags.firstExteriorStep = true;
    world.discovery.firstExteriorStep = true;
    world.phase = "expedition";
    pushEvent(runtime, "phase_changed", "You step out into the ash basin. The wreck becomes home in a single breath.", "first_step");
    runtime.savedGame = serializeSave(world, "First exterior step");
    pushEvent(runtime, "save", "Suit log mirrored to the black box.", "save");
  }

  if (world.phase === "expedition" && distance(world.player.position, crashworldBiome.machineSite) < 220) {
    world.discovery.relaySiteFound = true;
  }
};

const updateWorldMeta = (world: WorldState): void => {
  updatePlayerShelter(world);
  setGuidance(world);
  world.objectiveLabel = phaseObjective(world);
  world.ambientSubtitle = ambientSubtitleForWorld(world);
  world.nearestInteractionId = nearestInteraction(world)?.id ?? null;
  world.canSave = true;
};

export const serializeSave = (world: WorldState, checkpointLabel: string): SaveGame => ({
  savedAt: world.now,
  phase: world.phase,
  player: clone(world.player),
  ship: clone(world.ship),
  subsystems: clone(world.subsystems),
  hazard: clone(world.hazard),
  encounters: clone(world.encounters),
  discovery: clone(world.discovery),
  flags: clone(world.flags),
  checkpointLabel
});

export const hydrateSave = (save: SaveGame): WorldState => ({
  ...defaultWorld(save.player.name),
  now: save.savedAt,
  phase: save.phase,
  player: clone(save.player),
  ship: clone(save.ship),
  subsystems: clone(save.subsystems),
  hazard: clone(save.hazard),
  encounters: clone(save.encounters),
  discovery: clone(save.discovery),
  flags: clone(save.flags)
});

const audioForWorld = (world: WorldState, events: EventView[]): AudioState => ({
  windLevel: world.player.sheltered === "cockpit" ? 0.18 : world.player.sheltered === "ship" ? 0.28 : 0.7 + world.hazard.stormPulse * 0.14,
  hullStressLevel: world.player.sheltered === "cockpit" ? 0.72 : 0.22,
  electricalLevel: world.phase === "crash_wake" || world.phase === "interior_repair" ? 0.74 : 0.3 + world.hazard.electricalActivity * 0.3,
  threatLevel: world.activeThreatId ? 0.82 : world.flags.relayCoreRecovered ? 0.38 : 0.1,
  musicLevel: world.flags.firstExteriorStep ? (world.flags.fabricatorInstalled ? 0.18 : 0.08) : 0,
  muffled: world.player.sheltered === "cockpit",
  lastCues: events.slice(-6).map((event) => ({ id: event.cue ?? "storm", at: event.at }))
});

export class MatchEngine {
  private state: RuntimeState;

  constructor() {
    const world = defaultWorld("Mechanic");
    this.state = {
      connections: new Map(),
      world,
      events: [],
      moveInput: { x: 0, y: 0 },
      savedGame: serializeSave(world, "Initial wake"),
      lastToolUseAt: -TOOL_COOLDOWN_MS,
      lastMachineAttackAt: 0,
      activeInteraction: null,
      playerConnectionId: null
    };
  }

  addConnection(connectionId: string, name: string): void {
    const role: ConnectionState["role"] = this.state.playerConnectionId ? "observer" : "player";
    this.state.connections.set(connectionId, { id: connectionId, name, role });
    if (role === "player") {
      this.state.world = defaultWorld(name);
      this.state.playerConnectionId = connectionId;
      this.state.savedGame = serializeSave(this.state.world, "Initial wake");
      this.state.moveInput = { x: 0, y: 0 };
      this.state.lastToolUseAt = -TOOL_COOLDOWN_MS;
      this.state.lastMachineAttackAt = 0;
      this.state.activeInteraction = null;
      this.state.events = [];
    }
  }

  removeConnection(connectionId: string): void {
    const connection = this.state.connections.get(connectionId);
    this.state.connections.delete(connectionId);
    if (connection?.role === "player") {
      this.state.playerConnectionId = null;
      const next = [...this.state.connections.values()][0];
      if (next) {
        next.role = "player";
        this.state.playerConnectionId = next.id;
        this.state.world.player.name = next.name;
      }
    }
  }

  handleIntent(connectionId: string, intent: ClientIntent): void {
    const connection = this.state.connections.get(connectionId);
    if (!connection || connection.role !== "player") {
      return;
    }

    const player = this.state.world.player;
    if (intent.type === "move") {
      this.state.moveInput = intent.vector;
      return;
    }
    if (intent.type === "look") {
      player.yaw = intent.yaw;
      player.pitch = clamp(intent.pitch, -0.65, 0.45);
      return;
    }
    if (intent.type === "equip_tool") {
      const tool = toolById(player, intent.toolId);
      if (tool?.unlocked) {
        player.equippedTool = intent.toolId;
      }
      return;
    }
    if (intent.type === "interact") {
      if (this.state.activeInteraction) {
        return;
      }
      const target = activeInteractions(this.state.world).find(
        (interaction) => hasLineOfUse(player, interaction.position) && distance(player.position, interaction.position) <= interaction.radius + 40
      );
      if (target) {
        beginInteraction(this.state, target);
      }
      return;
    }
    if (intent.type === "use_tool") {
      applyToolUse(this.state);
      return;
    }
    if (intent.type === "save_game") {
      this.state.savedGame = serializeSave(this.state.world, "Manual save");
      pushEvent(this.state, "save", "Manual suit log created.", "save");
      return;
    }
    if (intent.type === "load_game" && this.state.savedGame) {
      this.state.world = hydrateSave(this.state.savedGame);
      this.state.activeInteraction = null;
      updateWorldMeta(this.state.world);
      pushEvent(this.state, "save", `Restored suit log: ${this.state.savedGame.checkpointLabel}.`, "save");
    }
  }

  update(): void {
    const world = this.state.world;
    world.tick += 1;
    world.now += TICK_MS;

    if (world.player.alive) {
      const move = normalize(this.state.moveInput);
      if ((move.x !== 0 || move.y !== 0) && !this.state.activeInteraction) {
        const forward = { x: Math.cos(world.player.yaw), y: Math.sin(world.player.yaw) };
        const right = { x: -forward.y, y: forward.x };
        const motion = {
          x: (forward.x * move.y + right.x * move.x) * PLAYER_SPEED * (TICK_MS / 1000),
          y: (forward.y * move.y + right.y * move.x) * PLAYER_SPEED * (TICK_MS / 1000)
        };
        const next = {
          x: world.player.position.x + motion.x,
          y: world.player.position.y + motion.y
        };
        if (moveAllowed(next, world)) {
          world.player.position = next;
        }
      }
    }

    if (this.state.activeInteraction && world.now >= this.state.activeInteraction.endsAt) {
      const interaction = findInteractionById(this.state.activeInteraction.id);
      this.state.activeInteraction = null;
      if (interaction) {
        applyInteraction(this.state, interaction);
      }
    }

    updatePlayerShelter(world);
    applyHazards(world);
    updateEncounters(this.state);
    updatePhase(this.state);
    updateWorldMeta(world);
  }

  createSnapshotFor(connectionId: string): WorldSnapshot {
    const connection = this.state.connections.get(connectionId);
    const hint = nearestInteraction(this.state.world);
    const events = this.state.events.slice(-12);

    if (!connection || connection.role === "observer") {
      return {
        world: this.state.world,
        interactionHint: hint,
        activeInteraction: buildActiveInteraction(this.state),
        events,
        audio: audioForWorld(this.state.world, events)
      };
    }

    return {
      world: this.state.world,
      interactionHint: hint,
      activeInteraction: buildActiveInteraction(this.state),
      events,
      audio: audioForWorld(this.state.world, events)
    };
  }

  getEventsSince(cursor: number): ServerEvent[] {
    return this.state.events.slice(cursor);
  }
}
