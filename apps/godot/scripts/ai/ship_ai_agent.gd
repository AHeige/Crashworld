extends "res://scripts/ai/world_ai_agent.gd"
class_name CrashworldShipAIAgent

func _init() -> void:
	agent_id = &"ship_mind"

func evaluate(snapshot: Dictionary, _memory: Array, _delta: float) -> Dictionary:
	var result := {
		"ship_boost": 0.0,
		"hint_text": "",
		"hint_duration": 0.0,
		"memory_note": ""
	}
	var distance_to_ship: float = snapshot.get("distance_to_ship", 0.0)
	var phase_name: String = snapshot.get("phase_name", "")
	var storm_closing: bool = snapshot.get("storm_return_started", false)
	var fire_out: bool = snapshot.get("repair_power_cable", false)

	if phase_name == "STABILIZATION" and not fire_out:
		result["ship_boost"] = 0.18
		if can_emit():
			result["hint_text"] = "Emergency foam first. The cockpit fire is feeding on a live line."
			result["hint_duration"] = 4.0
			result["memory_note"] = "Ship mind prioritized cockpit fire suppression."
			set_cooldown(10.0)
		return result

	if phase_name in ["FIRST_EXPLORATION", "FIRST_DISCOVERY", "RETURN_DURING_STORM", "SLICE_COMPLETE"]:
		result["ship_boost"] = clamp(remap(distance_to_ship, 4.0, 34.0, 0.05, 0.42), 0.05, 0.42)
		if storm_closing and distance_to_ship > 12.0 and can_emit():
			result["hint_text"] = "Pilgrim thermal spine still answers. Follow the warm hull lights home."
			result["hint_duration"] = 4.3
			result["memory_note"] = "Ship mind broadcasted return vector during storm."
			set_cooldown(12.0)
		elif phase_name == "FIRST_EXPLORATION" and distance_to_ship > 18.0 and can_emit():
			result["hint_text"] = "The wreck is still functioning as shelter. Do not lose its silhouette."
			result["hint_duration"] = 4.0
			result["memory_note"] = "Ship mind reinforced home/shelter attachment."
			set_cooldown(13.0)

	return result
