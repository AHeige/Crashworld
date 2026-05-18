import type {
  BiomeDefinition,
  InteractionTarget,
  Rect,
  ShipSubsystemState,
  Vec2,
  WorldFlags
} from "./types";

const rect = (x: number, y: number, width: number, height: number): Rect => ({ x, y, width, height });

export const crashworldBiome: BiomeDefinition = {
  id: "ash-basin",
  name: "Nadir Ash Basin",
  width: 2400,
  height: 1800,
  walkableZones: [
    rect(190, 470, 430, 250),
    rect(520, 550, 240, 120),
    rect(620, 540, 340, 180),
    rect(880, 500, 460, 260),
    rect(1260, 470, 500, 360),
    rect(1620, 540, 420, 260),
    rect(1860, 420, 260, 250),
    rect(1960, 370, 180, 130)
  ],
  shelterZones: [rect(190, 470, 430, 250), rect(520, 550, 240, 120)],
  stormZones: [rect(620, 540, 340, 180), rect(880, 500, 1260, 330)],
  landmarks: [
    {
      id: "ship",
      name: "Pilgrim Wreck",
      kind: "ship",
      position: { x: 410, y: 585 },
      description: "A half-buried industrial survey craft split across the basin wall."
    },
    {
      id: "relay",
      name: "Broken Relay Spur",
      kind: "relay",
      position: { x: 2050, y: 430 },
      description: "An ancient machine relay fused into black volcanic glass."
    },
    {
      id: "spire",
      name: "Needle Monolith",
      kind: "spire",
      position: { x: 2140, y: 190 },
      description: "A distant impossible spire that pierces the storm shelf."
    },
    {
      id: "wreck",
      name: "Cutter Husks",
      kind: "wreck",
      position: { x: 1450, y: 700 },
      description: "Burned industrial shells crushed into the ash by old impacts."
    }
  ],
  atmosphere: {
    skyTop: "#0f1115",
    skyBottom: "#49352d",
    fogColor: "#231c18",
    ambientColor: "#6f6259",
    stormColor: "#e39f6e",
    dustDensity: 0.7
  },
  crashSite: rect(150, 420, 700, 360),
  shipInterior: rect(220, 500, 360, 170),
  machineSite: rect(1940, 350, 200, 170)
};

export const crashworldInteractions: InteractionTarget[] = [
  {
    id: "cable-burn",
    label: "Burning cable bundle",
    kind: "cut_cable",
    position: { x: 344, y: 572 },
    radius: 78,
    prompt: "Sever the burning cable",
    detail: "A whipped power line spits arcs across the pilot couch.",
    requiredTool: "hands",
    activePhases: ["boot", "crash_wake", "interior_repair"],
    resultFlag: "cutPowerCable",
    autoDisable: true
  },
  {
    id: "coolant-manifold",
    label: "Coolant manifold",
    kind: "seal_leak",
    position: { x: 430, y: 620 },
    radius: 65,
    prompt: "Seal the coolant leak",
    detail: "Cold vapor pours from a split manifold beside the bulkhead.",
    requiredTool: "hands",
    activePhases: ["crash_wake", "interior_repair"],
    resultFlag: "sealedCoolant",
    autoDisable: true
  },
  {
    id: "aux-breaker",
    label: "Auxiliary breaker",
    kind: "breaker",
    position: { x: 510, y: 560 },
    radius: 60,
    prompt: "Reset auxiliary breaker",
    detail: "The breaker handle jitters under weak backup current.",
    requiredTool: "hands",
    activePhases: ["crash_wake", "interior_repair"],
    resultFlag: "breakerReset",
    autoDisable: true
  },
  {
    id: "battery-cradle",
    label: "Aux battery cradle",
    kind: "power_cell",
    position: { x: 560, y: 610 },
    radius: 60,
    prompt: "Restart auxiliary battery",
    detail: "The emergency cell needs to be reseated and kicked awake.",
    requiredTool: "hands",
    activePhases: ["crash_wake", "interior_repair"],
    resultFlag: "batteryRestarted",
    autoDisable: true
  },
  {
    id: "cockpit-hatch",
    label: "Cockpit hatch",
    kind: "hatch",
    position: { x: 700, y: 605 },
    radius: 80,
    prompt: "Crank open the jammed hatch",
    detail: "The hatch mechanism screams against twisted frame rails.",
    requiredTool: "hands",
    activePhases: ["interior_repair", "first_exit"],
    resultFlag: "hatchUnsealed"
  },
  {
    id: "field-save",
    label: "Ship uplink",
    kind: "save",
    position: { x: 520, y: 585 },
    radius: 75,
    prompt: "Sync suit log",
    detail: "The ship can still mirror your suit state into the black box.",
    requiredTool: "hands",
    activePhases: ["interior_repair", "first_exit", "expedition", "return_repair", "freeplay"],
    resultFlag: "savePoint"
  },
  {
    id: "relay-core",
    label: "Relay core",
    kind: "salvage",
    position: { x: 2050, y: 425 },
    radius: 85,
    prompt: "Extract the relay core",
    detail: "An intact lattice regulator hums deep inside the dead relay.",
    requiredTool: "arc_cutter",
    activePhases: ["expedition", "return_repair", "freeplay"],
    resultFlag: "relayCoreRecovered",
    autoDisable: true
  },
  {
    id: "fabricator-bench",
    label: "Fabricator bench",
    kind: "install",
    position: { x: 360, y: 535 },
    radius: 85,
    prompt: "Install relay core",
    detail: "The bench will run if the regulator seats cleanly.",
    requiredTool: "hands",
    activePhases: ["return_repair", "freeplay"],
    resultFlag: "fabricatorInstalled"
  }
];

export const defaultSubsystems = (): ShipSubsystemState[] => [
  {
    id: "emergency_power",
    name: "Emergency Power",
    status: "damaged",
    installedPartIds: [],
    unlockLabel: "Cabin lights and breakers stabilize."
  },
  {
    id: "life_support",
    name: "Life Support",
    status: "damaged",
    installedPartIds: [],
    unlockLabel: "Air scrubbers and thermal control stop the cabin from choking you."
  },
  {
    id: "fabricator",
    name: "Fabricator Bench",
    status: "offline",
    installedPartIds: [],
    unlockLabel: "Field maintenance and precision parts become possible."
  },
  {
    id: "comms",
    name: "Deep-band Comms",
    status: "offline",
    installedPartIds: [],
    unlockLabel: "Faint signals bleed through the static."
  }
];

export const defaultFlags = (): WorldFlags => ({
  cutPowerCable: false,
  sealedCoolant: false,
  breakerReset: false,
  batteryRestarted: false,
  hatchUnsealed: false,
  firstExteriorStep: false,
  relayCoreRecovered: false,
  fabricatorInstalled: false,
  signalHookTriggered: false,
  machineAwakened: false
});

export const findInteractionById = (interactionId: string): InteractionTarget | undefined =>
  crashworldInteractions.find((interaction) => interaction.id === interactionId);

export const landmarkById = new Map(crashworldBiome.landmarks.map((landmark) => [landmark.id, landmark]));

export const pointWithinZones = (point: Vec2, zones: Rect[]): boolean =>
  zones.some(
    (zone) =>
      point.x >= zone.x &&
      point.x <= zone.x + zone.width &&
      point.y >= zone.y &&
      point.y <= zone.y + zone.height
  );
