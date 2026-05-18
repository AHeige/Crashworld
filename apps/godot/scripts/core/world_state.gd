extends RefCounted
class_name CrashworldWorldState

enum Phase {
	WAKE_UP,
	STABILIZATION,
	HATCH_OPENING,
	FIRST_EXTERIOR_REVEAL,
	FIRST_EXPLORATION,
	FIRST_DISCOVERY,
	RETURN_DURING_STORM,
	SLICE_COMPLETE
}

const PHASE_COPY := {
	Phase.WAKE_UP: {
		"title": "Pilgrim Wreck",
		"objective": "Regain consciousness inside the wreck.",
		"body": "Wind. Hull groans. Firelight through cracked glass."
	},
	Phase.STABILIZATION: {
		"title": "Stabilization",
		"objective": "Make the cockpit survivable.",
		"body": "Fire, coolant, battery, utility spine."
	},
	Phase.HATCH_OPENING: {
		"title": "Pressure",
		"objective": "Crank the jammed hatch.",
		"body": "The ship is holding together just enough to let you leave it."
	},
	Phase.FIRST_EXTERIOR_REVEAL: {
		"title": "Outside",
		"objective": "Step into the basin.",
		"body": "The ship is still bigger than the wound you woke inside."
	},
	Phase.FIRST_EXPLORATION: {
		"title": "Signal",
		"objective": "Move toward the distant pulse.",
		"body": "Silhouette, motion, weather, silence."
	},
	Phase.FIRST_DISCOVERY: {
		"title": "Discovery",
		"objective": "Inspect the abandoned structure.",
		"body": "Something existed here before the crash."
	},
	Phase.RETURN_DURING_STORM: {
		"title": "Return",
		"objective": "Get back to the ship.",
		"body": "The wreck stops feeling broken and starts feeling like home."
	},
	Phase.SLICE_COMPLETE: {
		"title": "Shelter",
		"objective": "The first room survives.",
		"body": "Finish this space properly before pretending the planet exists."
	}
}

var phase: int = Phase.WAKE_UP
var wake_started: bool = false
var active_progress: float = 0.0
var ambient_hint_text: String = ""
var ambient_hint_timer: float = 0.0
var world_time: float = 0.0
var player_runtime: Dictionary = {}

var repairs := {
	"power_cable": false,
	"aux_battery": false,
	"coolant_seal": false,
	"emergency_restart": false
}

var hatch_ready: bool = false
var hatch_open: bool = false
var discovery_seen: bool = false
var storm_return_started: bool = false

var ai_boosts := {
	"ship": 0.0,
	"storm": 0.0,
	"beacon": 0.0,
	"relay": 0.0,
	"machine": 0.0
}

func tick(delta: float) -> void:
	world_time += delta
	ambient_hint_timer = max(ambient_hint_timer - delta, 0.0)
	if ambient_hint_timer <= 0.0:
		ambient_hint_text = ""

func set_phase(value: int) -> void:
	phase = value

func get_phase_name() -> String:
	match phase:
		Phase.WAKE_UP:
			return "WAKE_UP"
		Phase.STABILIZATION:
			return "STABILIZATION"
		Phase.HATCH_OPENING:
			return "HATCH_OPENING"
		Phase.FIRST_EXTERIOR_REVEAL:
			return "FIRST_EXTERIOR_REVEAL"
		Phase.FIRST_EXPLORATION:
			return "FIRST_EXPLORATION"
		Phase.FIRST_DISCOVERY:
			return "FIRST_DISCOVERY"
		Phase.RETURN_DURING_STORM:
			return "RETURN_DURING_STORM"
		Phase.SLICE_COMPLETE:
			return "SLICE_COMPLETE"
	return "UNKNOWN"

func get_phase_copy() -> Dictionary:
	return PHASE_COPY.get(phase, {})

func set_hint(text: String, duration: float = 4.0) -> void:
	ambient_hint_text = text
	ambient_hint_timer = duration

func mark_repair(interaction_id: StringName) -> void:
	var key := String(interaction_id)
	if repairs.has(key):
		repairs[key] = true

func all_repairs_done() -> bool:
	for value in repairs.values():
		if not value:
			return false
	return true

func apply_ai_output(output: Dictionary, smoothing: float = 0.08) -> void:
	ai_boosts["ship"] = lerp(float(ai_boosts["ship"]), float(output.get("ship_boost", 0.0)), smoothing)
	ai_boosts["storm"] = lerp(float(ai_boosts["storm"]), float(output.get("storm_boost", 0.0)), smoothing)
	ai_boosts["beacon"] = lerp(float(ai_boosts["beacon"]), float(output.get("beacon_boost", 0.0)), smoothing)
	ai_boosts["relay"] = lerp(float(ai_boosts["relay"]), float(output.get("relay_boost", 0.0)), smoothing)
	ai_boosts["machine"] = lerp(float(ai_boosts["machine"]), float(output.get("machine_boost", 0.0)), smoothing)

func set_player_runtime(peer_id: int, runtime: Dictionary) -> void:
	player_runtime[peer_id] = runtime

func get_player_runtime(peer_id: int) -> Dictionary:
	return player_runtime.get(peer_id, {})

func list_player_runtime_ids() -> Array:
	var ids := player_runtime.keys()
	ids.sort()
	return ids
