extends CharacterBody3D
class_name CrashworldPlayer

signal wake_requested(player: CrashworldPlayer)
signal interaction_requested(player: CrashworldPlayer, point)
signal focus_changed(player: CrashworldPlayer, point)

@export var look_sensitivity: float = 0.0021
@export var max_cruise_speed: float = 28.0
@export var max_boost_speed: float = 42.0
@export var forward_acceleration: float = 14.0
@export var vertical_thrust: float = 8.0
@export var gravity_pull: float = 4.8
@export var lift_factor: float = 1.08
@export var elevator_lift_factor: float = 3.2
@export var drag_factor: float = 0.028
@export var stall_speed: float = 6.0
@export var control_reference_speed: float = 18.0
@export var minimum_control_authority: float = 0.3
@export var max_pitch_degrees: float = 68.0
@export var max_bank_degrees: float = 180.0
@export var pitch_rate: float = 1.18
@export var bank_rate: float = 1.8
@export var roll_trim_rate: float = 1.08
@export var yaw_from_bank_rate: float = 0.62

@onready var head: Node3D = $Head
@onready var camera: Camera3D = $Head/Camera3D
@onready var ground_probe: RayCast3D = $GroundProbe

var controls_enabled: bool = false
var has_mouse_capture: bool = false
var current_focus = null
var peer_id: int = 0
var locally_controlled: bool = false
var flight_assist_enabled: bool = true
var ship_basis: Basis = Basis.IDENTITY
var look_yaw: float = 0.0
var look_pitch: float = 0.0
var visual_bank: float = 0.0
var throttle_target: float = 0.0
var throttle_current: float = 0.0
var yaw_rate_dps: float = 0.0
var last_heading_rad: float = 0.0
var has_heading_sample: bool = false
var boost_active: bool = false
var landed: bool = false
var altitude_m: float = 999.0
var look_delta: Vector2 = Vector2.ZERO
var pitch_input: float = 0.0
var bank_input: float = 0.0

func _ready() -> void:
	_ensure_action("throttle_up", KEY_W)
	_ensure_action("throttle_down", KEY_S)
	_ensure_action("throttle_increase", KEY_R)
	_ensure_action("throttle_decrease", KEY_F)
	_ensure_action("bank_left", KEY_A)
	_ensure_action("bank_right", KEY_D)
	_ensure_action("roll_left", KEY_Q)
	_ensure_action("roll_right", KEY_E)
	_ensure_action("ascend", KEY_SPACE)
	_ensure_action("descend", KEY_CTRL)
	_ensure_action("boost", KEY_SHIFT)
	_ensure_action("flight_assist_toggle", KEY_G)
	_ensure_action_with_keys("look_modifier", [KEY_ALT, KEY_META])
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	camera.current = locally_controlled
	head.position = Vector3(0, 0.0, 0.0)
	ground_probe.target_position = Vector3(0, -120, 0)
	ground_probe.enabled = true
	ship_basis = global_basis.orthonormalized()
	yaw_rate_dps = 0.0
	has_heading_sample = false

func configure_identity(new_peer_id: int, is_local: bool) -> void:
	peer_id = new_peer_id
	locally_controlled = is_local
	if camera:
		camera.current = is_local
	if not is_local:
		controls_enabled = false
		has_mouse_capture = false
	ship_basis = global_basis.orthonormalized()

func set_control_enabled(enabled: bool) -> void:
	if not locally_controlled:
		controls_enabled = false
		return
	controls_enabled = enabled
	if enabled:
		capture_mouse()
	else:
		release_mouse()

func capture_mouse() -> void:
	has_mouse_capture = true
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func release_mouse() -> void:
	has_mouse_capture = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _input(event: InputEvent) -> void:
	if not locally_controlled:
		return

	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		if not controls_enabled:
			wake_requested.emit(self)
			return
		if not has_mouse_capture:
			capture_mouse()
			return

	if event is InputEventMouseMotion and controls_enabled and has_mouse_capture:
		if Input.is_action_pressed("look_modifier"):
			look_delta += event.relative

	if event.is_action_pressed("ui_cancel"):
		release_mouse()

	if event.is_action_pressed("flight_assist_toggle") and controls_enabled:
		flight_assist_enabled = not flight_assist_enabled

func _physics_process(delta: float) -> void:
	_update_altitude()
	if not locally_controlled:
		velocity = Vector3.ZERO
		yaw_rate_dps = 0.0
		has_heading_sample = false
		move_and_slide()
		return

	if not controls_enabled:
		velocity = velocity.move_toward(Vector3.ZERO, delta * 3.0)
		yaw_rate_dps = move_toward(yaw_rate_dps, 0.0, delta * 18.0)
		has_heading_sample = false
		move_and_slide()
		_update_visual_feedback(delta)
		return

	boost_active = Input.is_action_pressed("boost")
	pitch_input = Input.get_action_strength("throttle_down") - Input.get_action_strength("throttle_up")
	bank_input = Input.get_action_strength("bank_right") - Input.get_action_strength("bank_left")
	var throttle_input: float = Input.get_action_strength("throttle_increase") - Input.get_action_strength("throttle_decrease")
	throttle_target = clamp(throttle_target + throttle_input * delta * 0.54, 0.0, 1.0)
	throttle_current = move_toward(throttle_current, throttle_target, delta * 0.9)

	var look_yaw_delta := -look_delta.x * look_sensitivity
	var look_pitch_delta := -look_delta.y * look_sensitivity
	look_delta = Vector2.ZERO
	if Input.is_action_pressed("look_modifier"):
		look_yaw = clamp(look_yaw + look_yaw_delta, deg_to_rad(-78.0), deg_to_rad(78.0))
		look_pitch = clamp(look_pitch + look_pitch_delta, deg_to_rad(-48.0), deg_to_rad(52.0))
	else:
		look_yaw = lerp(look_yaw, 0.0, delta * 8.0)
		look_pitch = lerp(look_pitch, 0.0, delta * 8.0)
	var roll_trim_input: float = Input.get_action_strength("roll_right") - Input.get_action_strength("roll_left")
	var local_right := ship_basis.x.normalized()
	var local_forward := (-ship_basis.z).normalized()
	var current_air_speed: float = max(velocity.length(), 0.0)
	var control_authority: float = lerp(
		minimum_control_authority,
		1.0,
		clamp((current_air_speed - stall_speed) / max(control_reference_speed - stall_speed, 1.0), 0.0, 1.0)
	)
	var pitch_step: float = pitch_input * delta * pitch_rate * control_authority
	var roll_step: float = (bank_input * bank_rate + roll_trim_input * roll_trim_rate) * delta * control_authority
	if abs(pitch_step) > 0.00001:
		ship_basis = ship_basis.rotated(local_right, pitch_step)
	if abs(roll_step) > 0.00001:
		ship_basis = ship_basis.rotated(local_forward, roll_step)
	ship_basis = ship_basis.orthonormalized()
	global_basis = ship_basis

	var forward := -global_basis.z.normalized()
	var ship_up := global_basis.y.normalized()
	var ship_right := global_basis.x.normalized()
	var up := Vector3.UP

	var target_forward_speed := throttle_current * (max_boost_speed if boost_active else max_cruise_speed)
	var vertical_input := Input.get_action_strength("ascend") - Input.get_action_strength("descend")

	var forward_speed: float = velocity.dot(forward)
	var throttle_error: float = target_forward_speed - forward_speed
	var thrust_accel: float = clamp(throttle_error * 1.8, -forward_acceleration, forward_acceleration)
	var acceleration := forward * thrust_accel

	var effective_speed: float = max(forward_speed, 0.0)
	var lift_ratio: float = clamp((effective_speed - stall_speed) / max(max_cruise_speed - stall_speed, 1.0), 0.0, 1.2)
	var lift_pressure: float = lift_ratio * lift_ratio
	var lift_accel: float = gravity_pull * lift_pressure * lift_factor + max(pitch_input, 0.0) * elevator_lift_factor * lift_pressure
	acceleration += ship_up * lift_accel

	if vertical_input != 0.0:
		acceleration += up * (vertical_input * vertical_thrust)

	acceleration += Vector3.DOWN * gravity_pull

	var drag_vector := Vector3.ZERO
	if velocity.length_squared() > 0.0001:
		drag_vector = -velocity.normalized() * velocity.length_squared() * drag_factor
	acceleration += drag_vector
	acceleration += -forward * (abs(pitch_input) * lift_pressure * 0.9)

	var side_slip: float = velocity.dot(ship_right)
	acceleration += -ship_right * side_slip * 1.6

	if flight_assist_enabled:
		var world_up_alignment: float = ship_up.dot(up)
		if abs(vertical_input) < 0.05 and effective_speed > stall_speed:
			acceleration += up * max(world_up_alignment, -0.2) * 0.9

	velocity += acceleration * delta
	if velocity.dot(forward) < 0.0:
		velocity -= forward * velocity.dot(forward)
	velocity = velocity.limit_length(max_boost_speed)

	var vertical_speed_current: float = velocity.dot(up)
	landed = altitude_m < 2.6 and abs(vertical_speed_current) < 3.0 and velocity.length() < 8.0 and throttle_current < 0.24
	if landed and vertical_input <= 0.0:
		velocity.y = min(velocity.y, -0.2)

	_update_yaw_rate_from_motion(delta)
	move_and_slide()
	_update_visual_feedback(delta, roll_trim_input)

func get_flight_snapshot() -> Dictionary:
	return {
		"throttle_normalized": throttle_current,
		"speed_mps": get_speed_mps(),
		"altitude_m": altitude_m,
		"vertical_speed_mps": velocity.y,
		"yaw_rate_dps": yaw_rate_dps,
		"boost_active": boost_active,
		"flight_assist": flight_assist_enabled,
		"landed": landed
	}

func get_speed_mps() -> float:
	return velocity.length()

func _update_altitude() -> void:
	ground_probe.force_raycast_update()
	if ground_probe.is_colliding():
		altitude_m = max(global_position.distance_to(ground_probe.get_collision_point()) - 0.9, 0.0)
	else:
		altitude_m = 999.0

func _update_visual_feedback(delta: float, roll_trim_input: float = 0.0) -> void:
	visual_bank = lerp_angle(visual_bank, _signed_roll_angle(), delta * 5.0)
	head.rotation = Vector3(look_pitch, look_yaw, visual_bank * 0.06)
	camera.fov = lerp(camera.fov, 72.0 if boost_active else 68.0, delta * 3.0)

func _update_yaw_rate_from_motion(delta: float) -> void:
	var planar_velocity := Vector2(velocity.x, velocity.z)
	if planar_velocity.length_squared() < 0.04 or delta <= 0.0:
		yaw_rate_dps = move_toward(yaw_rate_dps, 0.0, delta * 10.0)
		has_heading_sample = false
		return
	var heading_rad: float = atan2(planar_velocity.x, planar_velocity.y)
	if not has_heading_sample:
		last_heading_rad = heading_rad
		has_heading_sample = true
		yaw_rate_dps = 0.0
		return
	var delta_heading: float = wrapf(heading_rad - last_heading_rad, -PI, PI)
	last_heading_rad = heading_rad
	yaw_rate_dps = rad_to_deg(delta_heading) / delta

func _signed_roll_angle() -> float:
	var world_up := Vector3.UP
	var ship_up := global_basis.y.normalized()
	var ship_right := global_basis.x.normalized()
	return atan2(ship_right.dot(world_up), ship_up.dot(world_up))

func _ensure_action(action_name: StringName, keycode: Key) -> void:
	if InputMap.has_action(action_name):
		return
	InputMap.add_action(action_name)
	var event := InputEventKey.new()
	event.physical_keycode = keycode
	InputMap.action_add_event(action_name, event)

func _ensure_action_with_keys(action_name: StringName, keycodes: Array) -> void:
	if not InputMap.has_action(action_name):
		InputMap.add_action(action_name)
	for keycode in keycodes:
		var already_present := false
		for existing in InputMap.action_get_events(action_name):
			if existing is InputEventKey and (existing.keycode == keycode or existing.physical_keycode == keycode):
				already_present = true
				break
		if already_present:
			continue
		var event := InputEventKey.new()
		event.keycode = keycode
		InputMap.action_add_event(action_name, event)
