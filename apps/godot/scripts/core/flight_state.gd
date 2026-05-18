extends RefCounted
class_name CrashworldFlightState

var world_time: float = 0.0
var controls_engaged: bool = false
var ambient_hint_text: String = ""
var ambient_hint_timer: float = 0.0
var throttle_normalized: float = 0.0
var speed_mps: float = 0.0
var altitude_m: float = 0.0
var vertical_speed_mps: float = 0.0
var yaw_rate_dps: float = 0.0
var boost_active: bool = false
var flight_assist: bool = true
var landed: bool = false
var player_runtime: Dictionary = {}
var canyon_run_started: bool = false
var storm_front_active: bool = false
var giant_structure_revealed: bool = false
var lightning_flash_energy: float = 0.0

func tick(delta: float) -> void:
	world_time += delta
	ambient_hint_timer = max(ambient_hint_timer - delta, 0.0)
	if ambient_hint_timer <= 0.0:
		ambient_hint_text = ""

func set_hint(text: String, duration: float = 4.0) -> void:
	ambient_hint_text = text
	ambient_hint_timer = duration

func sync_from_flight(snapshot: Dictionary) -> void:
	throttle_normalized = float(snapshot.get("throttle_normalized", 0.0))
	speed_mps = float(snapshot.get("speed_mps", 0.0))
	altitude_m = float(snapshot.get("altitude_m", 0.0))
	vertical_speed_mps = float(snapshot.get("vertical_speed_mps", 0.0))
	yaw_rate_dps = float(snapshot.get("yaw_rate_dps", 0.0))
	boost_active = bool(snapshot.get("boost_active", false))
	flight_assist = bool(snapshot.get("flight_assist", true))
	landed = bool(snapshot.get("landed", false))

func set_player_runtime(peer_id: int, runtime: Dictionary) -> void:
	player_runtime[peer_id] = runtime

func get_player_runtime(peer_id: int) -> Dictionary:
	return player_runtime.get(peer_id, {})
