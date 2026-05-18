extends "res://scripts/ai/world_ai_agent.gd"
class_name CrashworldMachineAIAgent

var suspicion: float = 0.0

func _init() -> void:
	agent_id = &"machine_watcher"

func evaluate(snapshot: Dictionary, _memory: Array, delta: float) -> Dictionary:
	var result := {
		"machine_boost": 0.0,
		"hint_text": "",
		"hint_duration": 0.0,
		"memory_note": ""
	}
	var phase_name: String = snapshot.get("phase_name", "")
	var distance_to_beacon: float = snapshot.get("distance_to_beacon", 999.0)
	var discovery_seen: bool = snapshot.get("discovery_seen", false)
	var facing_beacon: float = snapshot.get("facing_beacon", 0.0)

	if phase_name in ["FIRST_EXPLORATION", "FIRST_DISCOVERY", "RETURN_DURING_STORM"]:
		suspicion = clamp(suspicion + max(0.0, 18.0 - distance_to_beacon) * 0.006 * delta + facing_beacon * 0.02 * delta, 0.0, 1.0)
	else:
		suspicion = max(suspicion - delta * 0.1, 0.0)

	result["machine_boost"] = suspicion * 0.45
	if discovery_seen and can_emit():
		result["hint_text"] = "Something just noticed that the wreck is no longer silent."
		result["hint_duration"] = 4.2
		result["memory_note"] = "Machine watcher acknowledged discovery trigger."
		set_cooldown(13.0)

	return result
