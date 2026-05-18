export type GamePhase =
  | "boot"
  | "crash_wake"
  | "interior_repair"
  | "first_exit"
  | "expedition"
  | "return_repair"
  | "freeplay";

export type ToolId = "hands" | "arc_cutter" | "impact_driver" | "pulse_emitter";
export type ThreatKind = "sentry" | "walker";
export type EncounterMode = "dormant" | "alert" | "searching" | "stunned" | "disabled";
export type SubsystemId = "emergency_power" | "life_support" | "fabricator" | "comms";
export type ShelterState = "cockpit" | "ship" | "field" | "exposed";
export type InteractionKind =
  | "cut_cable"
  | "seal_leak"
  | "power_cell"
  | "breaker"
  | "hatch"
  | "salvage"
  | "install"
  | "terminal"
  | "save";
export type AudioCueId =
  | "spark"
  | "cut"
  | "coolant"
  | "breaker"
  | "battery"
  | "hatch"
  | "crank"
  | "storm"
  | "warning"
  | "machine_alert"
  | "machine_hit"
  | "repair_online"
  | "first_step"
  | "signal_hook"
  | "save";

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LandmarkDefinition {
  id: string;
  name: string;
  kind: "ship" | "basin" | "relay" | "spire" | "wreck" | "shelter";
  position: Vec2;
  description: string;
}

export interface AtmosphereProfile {
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  ambientColor: string;
  stormColor: string;
  dustDensity: number;
}

export interface BiomeDefinition {
  id: string;
  name: string;
  width: number;
  height: number;
  walkableZones: Rect[];
  shelterZones: Rect[];
  stormZones: Rect[];
  landmarks: LandmarkDefinition[];
  atmosphere: AtmosphereProfile;
  crashSite: Rect;
  shipInterior: Rect;
  machineSite: Rect;
}

export interface ShipSubsystemState {
  id: SubsystemId;
  name: string;
  status: "offline" | "damaged" | "online";
  installedPartIds: string[];
  unlockLabel: string;
}

export interface ShipState {
  hullStress: number;
  hatchOpen: boolean;
  emergencyPowerOnline: boolean;
  lifeSupportStable: boolean;
  fabricatorOnline: boolean;
  commsOnline: boolean;
  homeComfort: number;
}

export interface ToolState {
  id: ToolId;
  label: string;
  durability: number;
  unlocked: boolean;
  ammo: number;
}

export interface PlayerState {
  name: string;
  position: Vec2;
  yaw: number;
  pitch: number;
  health: number;
  suitIntegrity: number;
  suitPower: number;
  exposure: number;
  sheltered: ShelterState;
  equippedTool: ToolId;
  tools: ToolState[];
  carriedPartId: string | null;
  alive: boolean;
}

export interface HazardState {
  ashIntensity: number;
  electricalActivity: number;
  visibility: number;
  wind: number;
  temperature: number;
  stormPulse: number;
}

export interface EncounterState {
  id: string;
  name: string;
  kind: ThreatKind;
  position: Vec2;
  facing: number;
  home: Vec2;
  state: EncounterMode;
  health: number;
  stunMs: number;
  aggroRadius: number;
  weakPointOpen: boolean;
  awareness: number;
  active: boolean;
}

export interface InteractionTarget {
  id: string;
  label: string;
  kind: InteractionKind;
  position: Vec2;
  radius: number;
  prompt: string;
  detail: string;
  requiredTool: ToolId;
  activePhases: GamePhase[];
  resultFlag: string;
  autoDisable?: boolean;
}

export interface GuidanceCue {
  id: string;
  source: "ai" | "environment" | "suit";
  title: string;
  body: string;
}

export interface DiscoveryState {
  interiorStabilized: boolean;
  firstExteriorStep: boolean;
  relaySiteFound: boolean;
  relayCoreRecovered: boolean;
  fabricatorInstalled: boolean;
  machineDefeated: boolean;
}

export interface WorldFlags {
  cutPowerCable: boolean;
  sealedCoolant: boolean;
  breakerReset: boolean;
  batteryRestarted: boolean;
  hatchUnsealed: boolean;
  firstExteriorStep: boolean;
  relayCoreRecovered: boolean;
  fabricatorInstalled: boolean;
  signalHookTriggered: boolean;
  machineAwakened: boolean;
}

export interface WorldState {
  tick: number;
  now: number;
  phase: GamePhase;
  biome: BiomeDefinition;
  player: PlayerState;
  ship: ShipState;
  subsystems: ShipSubsystemState[];
  hazard: HazardState;
  encounters: EncounterState[];
  interactions: InteractionTarget[];
  guidance: GuidanceCue;
  discovery: DiscoveryState;
  flags: WorldFlags;
  nearestInteractionId: string | null;
  activeThreatId: string | null;
  objectiveLabel: string;
  canSave: boolean;
  ambientSubtitle: string;
}

export interface SaveGame {
  savedAt: number;
  phase: GamePhase;
  player: PlayerState;
  ship: ShipState;
  subsystems: ShipSubsystemState[];
  hazard: HazardState;
  encounters: EncounterState[];
  discovery: DiscoveryState;
  flags: WorldFlags;
  checkpointLabel: string;
}

export interface EventView {
  id: string;
  at: number;
  type:
    | "interaction"
    | "phase_changed"
    | "encounter_changed"
    | "player_damaged"
    | "subsystem_online"
    | "guidance"
    | "save";
  label: string;
  cue?: AudioCueId;
}

export interface AudioState {
  windLevel: number;
  hullStressLevel: number;
  electricalLevel: number;
  threatLevel: number;
  musicLevel: number;
  muffled: boolean;
  lastCues: Array<{
    id: AudioCueId;
    at: number;
  }>;
}

export interface InteractionHint {
  id: string;
  label: string;
  prompt: string;
  detail: string;
  distance: number;
}

export interface ActiveInteractionState {
  id: string;
  label: string;
  prompt: string;
  detail: string;
  progress: number;
}

export interface WorldSnapshot {
  world: WorldState;
  interactionHint: InteractionHint | null;
  activeInteraction: ActiveInteractionState | null;
  events: EventView[];
  audio: AudioState;
}

export type ClientIntent =
  | { type: "move"; vector: Vec2 }
  | { type: "look"; yaw: number; pitch: number }
  | { type: "interact" }
  | { type: "use_tool" }
  | { type: "equip_tool"; toolId: ToolId }
  | { type: "save_game" }
  | { type: "load_game" };

export type ClientMessage =
  | {
      type: "join";
      name: string;
    }
  | {
      type: "intent";
      intent: ClientIntent;
    };

export interface ServerEvent {
  id: string;
  at: number;
  type: EventView["type"];
  label: string;
  cue?: AudioCueId;
}

export type ServerMessage =
  | { type: "snapshot"; snapshot: WorldSnapshot }
  | { type: "event"; event: ServerEvent };
