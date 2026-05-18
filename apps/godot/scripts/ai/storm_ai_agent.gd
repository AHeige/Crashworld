extends "res://scripts/ai/world_ai_agent.gd"
class_name CrashworldStormAIAgent

var exposure_time: float = 0.0

func _init() -> void:
	agent_id = &"storm_driver"

func evaluate(snapshot: Dictionary, _memory: Array, delta: float) -> Dictionary:
	var result := {
		"storm_boost": 0.0,
		"hint_text": "",
		"hint_duration": 0.0,
		"memory_note": ""
	}
	var outside: bool = snapshot.get("outside_ship", false)
	var near_home: bool = snapshot.get("distance_to_ship", 0.0) < 8.5
	var phase_name: String = snapshot.get("phase_name", "")
	var storm_closing: bool = snapshot.get("storm_return_started", false)

	if outside and not near_home:
		exposure_time += delta
	else:
		exposure_time = max(exposure_time - delta * 1.5, 0.0)

	result["storm_boost"] = clamp(exposure_time / 24.0, 0.0, 0.38)
	if storm_closing:
		result["storm_boost"] = max(result["storm_boost"], 0.26)

	if phase_name == "FIRST_EXPLORATION" and exposure_time > 8.0 and can_emit():
		result["hint_text"] = "The basin is starting to close around you."
		result["hint_duration"] = 3.8
		result["memory_note"] = "Storm pressure increased after extended exposure."
		set_cooldown(11.0)
	elif phase_name == "RETURN_DURING_STORM" and can_emit():
		result["hint_text"] = "Visibility is collapsing. Stay with the hull lights."
		result["hint_duration"] = 3.8
		result["memory_note"] = "Storm driver escalated urgency during return."
		set_cooldown(10.0)

	return result
