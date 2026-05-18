extends RefCounted
class_name CrashworldAIService

const CrashworldAIDirector = preload("res://scripts/ai/world_ai_director.gd")
const CrashworldWorldState = preload("res://scripts/core/world_state.gd")

var director

func _init() -> void:
	director = CrashworldAIDirector.new()

func update(state: CrashworldWorldState, player: CrashworldPlayer, signal_anchor: Vector3, ship_anchor: Vector3, delta: float) -> Dictionary:
	if player == null:
		return {}
	var snapshot := _build_snapshot(state, player, signal_anchor, ship_anchor)
	var output: Dictionary = director.update(snapshot, delta)
	state.apply_ai_output(output)
	return output

func get_director():
	return director

func list_agents() -> Array:
	return director.list_agents()

func get_agent(agent_id: StringName):
	return director.get_agent(agent_id)

func get_memory() -> Array[Dictionary]:
	return director.get_memory()

func _build_snapshot(state: CrashworldWorldState, player: CrashworldPlayer, signal_anchor: Vector3, ship_anchor: Vector3) -> Dictionary:
	var player_forward := -player.global_basis.z
	player_forward.y = 0.0
	player_forward = player_forward.normalized()
	var to_signal := signal_anchor - player.global_position
	var flat_to_signal := Vector3(to_signal.x, 0.0, to_signal.z)
	var distance_to_signal := flat_to_signal.length()
	var facing_signal := 0.0
	if distance_to_signal > 0.001:
		facing_signal = max(player_forward.dot(flat_to_signal.normalized()), 0.0)

	return {
		"world_time": state.world_time,
		"phase_name": state.get_phase_name(),
		"distance_to_ship": player.global_position.distance_to(ship_anchor),
		"distance_to_beacon": distance_to_signal,
		"facing_beacon": facing_signal,
		"outside_ship": player.global_position.distance_to(ship_anchor) > 6.0,
		"storm_return_started": state.storm_return_started,
		"discovery_seen": state.discovery_seen,
		"repair_power_cable": state.repairs["power_cable"],
		"repair_aux_battery": state.repairs["aux_battery"],
		"repair_coolant_seal": state.repairs["coolant_seal"],
		"repair_emergency_restart": state.repairs["emergency_restart"]
	}
