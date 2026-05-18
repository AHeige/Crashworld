extends "res://scripts/ai/world_ai_agent.gd"
class_name CrashworldSignalAIAgent

func _init() -> void:
	agent_id = &"signal_interpreter"

func evaluate(snapshot: Dictionary, _memory: Array, _delta: float) -> Dictionary:
	var result := {
		"beacon_boost": 0.0,
		"relay_boost": 0.0,
		"hint_text": "",
		"hint_duration": 0.0,
		"memory_note": ""
	}
	var facing_beacon: float = snapshot.get("facing_beacon", 0.0)
	var distance_to_beacon: float = snapshot.get("distance_to_beacon", 999.0)
	var phase_name: String = snapshot.get("phase_name", "")

	result["beacon_boost"] = clamp(facing_beacon, 0.0, 1.0) * 0.42
	result["relay_boost"] = clamp(remap(distance_to_beacon, 40.0, 10.0, 0.0, 0.34), 0.0, 0.34)

	if phase_name in ["FIRST_EXPLORATION", "FIRST_DISCOVERY"] and facing_beacon > 0.84 and can_emit():
		result["hint_text"] = "The fractured beacon is not random noise. It is trying to resolve you."
		result["hint_duration"] = 4.0
		result["memory_note"] = "Signal interpreter responded to player gaze alignment."
		set_cooldown(12.0)
	elif phase_name == "FIRST_DISCOVERY" and distance_to_beacon < 12.0 and can_emit():
		result["hint_text"] = "The signal is older than the wreck. Older than the flight path."
		result["hint_duration"] = 4.2
		result["memory_note"] = "Signal interpreter escalated mystery at relay range."
		set_cooldown(14.0)

	return result
