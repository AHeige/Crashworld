extends Node3D

const CrashworldFlightState = preload("res://scripts/core/flight_state.gd")
const CrashworldAIService = preload("res://scripts/services/ai_service.gd")
const CrashworldSessionService = preload("res://scripts/services/session_service.gd")
const CrashworldPlayerRegistry = preload("res://scripts/services/player_registry.gd")
const CrashworldFlightHUDController = preload("res://scripts/ui/flight_hud_controller.gd")
const CrashworldFlightWorldBuilder = preload("res://scripts/builders/flight_world_builder.gd")
const PlayerScene = preload("res://scenes/player.tscn")

@onready var world_environment: WorldEnvironment = $WorldEnvironment
@onready var storm_light: DirectionalLight3D = $StormLight
@onready var cockpit_root: Node3D = $Cockpit
@onready var exterior_root: Node3D = $Exterior
@onready var landmarks_root: Node3D = $Landmarks
@onready var signals_root: Node3D = $Signals
@onready var players_root: Node3D = $Players
@onready var prompt_panel: Control = $HUD/Root/Prompt
@onready var prompt_text: RichTextLabel = $HUD/Root/Prompt/PromptMargin/PromptText
@onready var status_panel: Control = $HUD/Root/Status
@onready var status_text: RichTextLabel = $HUD/Root/Status/StatusMargin/StatusText
@onready var yaw_panel: Control = $HUD/Root/YawIndicator
@onready var yaw_text: RichTextLabel = $HUD/Root/YawIndicator/YawMargin/YawText
@onready var wake_overlay: ColorRect = $HUD/Root/WakeOverlay
@onready var wake_text: RichTextLabel = $HUD/Root/WakeOverlay/WakeCard/WakeMargin/WakeText

var state: CrashworldFlightState
var ai_service: CrashworldAIService
var session_service: CrashworldSessionService
var player_registry: CrashworldPlayerRegistry
var hud: CrashworldFlightHUDController
var world_builder: CrashworldFlightWorldBuilder
var world_refs: Dictionary = {}

func _ready() -> void:
	_configure_environment()
	_bootstrap_services()
	_build_world()
	_spawn_initial_players()
	_show_boot_message()
	hud.render(state)

func _process(delta: float) -> void:
	state.tick(delta)
	_sync_player_runtime()
	var local_player := _local_player()
	if local_player == null:
		return
	state.sync_from_flight(local_player.get_flight_snapshot())
	_wrap_player_on_planet(local_player)
	_update_cinematic_setpiece(local_player, delta)
	_animate_world(delta)
	hud.render(state)

func get_ai_service() -> CrashworldAIService:
	return ai_service

func get_world_state() -> CrashworldFlightState:
	return state

func get_logic_layer() -> Dictionary:
	return {
		"flight_state": state,
		"ai_service": ai_service,
		"session_service": session_service,
		"player_registry": player_registry,
		"world_refs": world_refs
	}

func _bootstrap_services() -> void:
	state = CrashworldFlightState.new()
	ai_service = CrashworldAIService.new()
	session_service = CrashworldSessionService.new()
	session_service.bootstrap_local_host()
	player_registry = CrashworldPlayerRegistry.new()
	player_registry.configure(session_service.get_local_peer_id())
	hud = CrashworldFlightHUDController.new()
	hud.bind(prompt_panel, prompt_text, status_panel, status_text, yaw_panel, yaw_text, wake_overlay, wake_text)
	world_builder = CrashworldFlightWorldBuilder.new()

func _build_world() -> void:
	_clear_root(cockpit_root)
	world_refs = world_builder.build(exterior_root, landmarks_root, signals_root)
	_disable_scene_shadows(exterior_root)
	_disable_scene_shadows(landmarks_root)
	_disable_scene_shadows(signals_root)

func _spawn_initial_players() -> void:
	_clear_root(players_root)
	for peer_id in session_service.list_peer_ids():
		var actor := PlayerScene.instantiate() as CrashworldPlayer
		actor.name = "Player_%s" % peer_id
		players_root.add_child(actor)
		actor.set_multiplayer_authority(peer_id)
		actor.configure_identity(peer_id, session_service.is_local_peer(peer_id))
		player_registry.register_player(peer_id, actor)
		actor.wake_requested.connect(_on_wake_requested)
	_place_players()

func _place_players() -> void:
	var spawn_points: Array = world_refs.get("spawn_points", [])
	for index in range(player_registry.list_players().size()):
		var actor: CrashworldPlayer = player_registry.list_players()[index]
		var spawn := _spawn_data_for_index(index, spawn_points)
		actor.global_position = Vector3(spawn.get("position", Vector3.ZERO))
		actor.rotation = Vector3(float(spawn.get("pitch", 0.0)), float(spawn.get("yaw", 0.0)), 0.0)
		actor.ship_basis = actor.global_basis.orthonormalized()
		actor.set_control_enabled(false)

func _configure_environment() -> void:
	var environment := world_environment.environment
	if environment == null:
		environment = Environment.new()
		world_environment.environment = environment
	environment.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_material := PanoramaSkyMaterial.new()
	sky_material.panorama = _build_orientation_sky_texture()
	sky.sky_material = sky_material
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 0.62
	environment.fog_enabled = true
	environment.fog_density = 0.004
	environment.fog_light_color = Color("8d7a68")
	environment.fog_light_energy = 0.24
	environment.volumetric_fog_enabled = true
	environment.volumetric_fog_density = 0.016
	environment.glow_enabled = false
	storm_light.shadow_enabled = false
	storm_light.light_energy = 1.2
	storm_light.light_color = Color("d7c4b3")

func _build_orientation_sky_texture() -> Texture2D:
	var width := 1024
	var height := 512
	var image := Image.create(width, height, false, Image.FORMAT_RGBA8)
	var zenith := Color("111724")
	var upper_sky := Color("2b3646")
	var horizon_glow := Color("b6845a")
	var dust_band := Color("83624a")
	var lower_haze := Color("3a2c25")
	var nadir := Color("17110f")

	for y in range(height):
		var v := float(y) / float(height - 1)
		var row_color := nadir
		if v < 0.38:
			var t0: float = clamp(v / 0.38, 0.0, 1.0)
			row_color = zenith.lerp(upper_sky, pow(t0, 0.8))
		elif v < 0.47:
			var t1: float = clamp((v - 0.38) / 0.09, 0.0, 1.0)
			row_color = upper_sky.lerp(horizon_glow, t1)
		elif v < 0.53:
			var t2: float = clamp((v - 0.47) / 0.06, 0.0, 1.0)
			row_color = horizon_glow.lerp(dust_band, t2)
		elif v < 0.66:
			var t3: float = clamp((v - 0.53) / 0.13, 0.0, 1.0)
			row_color = dust_band.lerp(lower_haze, t3)
		else:
			var t4: float = clamp((v - 0.66) / 0.34, 0.0, 1.0)
			row_color = lower_haze.lerp(nadir, t4)

		for x in range(width):
			var u := float(x) / float(width - 1)
			var lateral_wave := sin(u * TAU * 3.0) * 0.015 + sin(u * TAU * 11.0) * 0.007
			var horizon_emphasis := exp(-pow((v - 0.5) / 0.045, 2.0)) * 0.12
			var color := row_color.lightened(horizon_emphasis + lateral_wave)
			if v < 0.24:
				var star_gate := sin(u * TAU * 41.0 + v * 93.0) * cos(u * TAU * 17.0 - v * 57.0)
				if star_gate > 0.992:
					color = color.lerp(Color("c6d6e6"), 0.65)
			image.set_pixel(x, y, color)

	return ImageTexture.create_from_image(image)

func _show_boot_message() -> void:
	hud.set_boot_copy(
		"Flight Prototype",
		"Start airborne above a lonely planet and tune the ship until low-altitude flight feels natural.",
		"Click to fly. Hold Alt or Command to look around. R throttle up. F throttle down. W nose down. S nose up. A/D roll. Q/E trim roll. Space/Ctrl rise/fall."
	)
	state.set_hint("R increases throttle. F reduces throttle. The camera is now clean so you can tune pure flight feel.", 6.0)

func _update_cinematic_setpiece(local_player: CrashworldPlayer, delta: float) -> void:
	return

func _animate_world(delta: float) -> void:
	var beacon_light: OmniLight3D = world_refs.get("beacon_light")
	var pad_light: OmniLight3D = world_refs.get("pad_light")
	var lightning_light: DirectionalLight3D = world_refs.get("lightning_light")
	var storm_fog: FogVolume = world_refs.get("storm_fog")
	var megastructure: Node3D = world_refs.get("megastructure")
	if beacon_light:
		beacon_light.shadow_enabled = false
		beacon_light.light_energy = 2.2
	if pad_light:
		pad_light.shadow_enabled = false
		pad_light.light_energy = 0.8
	if lightning_light:
		lightning_light.shadow_enabled = false
		lightning_light.light_energy = 0.0
	if storm_fog and storm_fog.material is FogMaterial:
		var fog_material := storm_fog.material as FogMaterial
		fog_material.density = 0.016
	if megastructure:
		megastructure.visible = true
	world_environment.environment.fog_density = 0.004
	world_environment.environment.volumetric_fog_density = 0.016
	storm_light.light_energy = 1.2

func _on_wake_requested(source_player: CrashworldPlayer) -> void:
	if source_player == null or not session_service.is_local_peer(source_player.peer_id):
		return
	state.controls_engaged = true
	source_player.set_control_enabled(true)
	state.set_hint("Find a rhythm: throttle first, altitude second, boost only when the line is clean.", 5.5)

func _sync_player_runtime() -> void:
	for actor in player_registry.list_players():
		if actor == null:
			continue
		state.set_player_runtime(actor.peer_id, {
			"peer_id": actor.peer_id,
			"is_local": actor.locally_controlled,
			"position": actor.global_position,
			"rotation": actor.rotation,
			"controls_enabled": actor.controls_enabled,
			"flight": actor.get_flight_snapshot()
		})

func _spawn_data_for_index(index: int, spawn_points: Array) -> Dictionary:
	if index >= 0 and index < spawn_points.size():
		return spawn_points[index]
	return {
		"position": Vector3(index * 6.0, 28.0, 44.0 + index * 3.0),
		"yaw": deg_to_rad(180.0),
		"pitch": 0.0
	}

func _local_player() -> CrashworldPlayer:
	return player_registry.get_local_player()

func _wrap_player_on_planet(local_player: CrashworldPlayer) -> void:
	var extent := float(world_refs.get("planet_wrap_extent", 0.0))
	if extent <= 0.0:
		return
	var wrapped := false
	var next_position := local_player.global_position
	if next_position.x > extent:
		next_position.x -= extent * 2.0
		wrapped = true
	elif next_position.x < -extent:
		next_position.x += extent * 2.0
		wrapped = true
	if next_position.z > extent:
		next_position.z -= extent * 2.0
		wrapped = true
	elif next_position.z < -extent:
		next_position.z += extent * 2.0
		wrapped = true
	if wrapped:
		local_player.global_position = next_position

func _clear_root(root: Node) -> void:
	for child in root.get_children():
		child.queue_free()

func _disable_scene_shadows(root: Node) -> void:
	for child in root.get_children():
		if child is Light3D:
			(child as Light3D).shadow_enabled = false
		_disable_scene_shadows(child)
