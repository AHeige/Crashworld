extends RefCounted
class_name CrashworldWorldAIAgent

var agent_id: StringName = &"agent"
var cooldown_remaining: float = 0.0

func step(delta: float) -> void:
	cooldown_remaining = max(cooldown_remaining - delta, 0.0)

func can_emit() -> bool:
	return cooldown_remaining <= 0.0

func set_cooldown(seconds: float) -> void:
	cooldown_remaining = seconds

func evaluate(_snapshot: Dictionary, _memory: Array, _delta: float) -> Dictionary:
	return {}
