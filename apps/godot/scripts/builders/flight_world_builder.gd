extends RefCounted
class_name CrashworldFlightWorldBuilder

const CrashworldStyle = preload("res://scripts/world_style.gd")
const CrashworldKits = preload("res://scripts/world_kits.gd")

var material_cache: Dictionary = {}

func build(exterior_root: Node3D, landmarks_root: Node3D, signals_root: Node3D) -> Dictionary:
	_clear_root(exterior_root)
	_clear_root(landmarks_root)
	_clear_root(signals_root)

	var refs := {
		"spawn_points": [
			{
				"position": Vector3(0.0, 28.0, 44.0),
				"yaw": deg_to_rad(180.0),
				"pitch": deg_to_rad(-2.0)
			}
		],
		"ship_anchor": Vector3.ZERO,
		"signal_anchor": Vector3(0.0, 32.0, -120.0),
		"planet_wrap_extent": 420.0
	}

	var rock_material := _make_polyhaven_surface_material(
		"flight_rock",
		"res://assets/textures/polyhaven/rocky_trail/rocky_trail_diff_2k.jpg",
		"res://assets/textures/polyhaven/rocky_trail/rocky_trail_arm_2k.jpg",
		"res://assets/textures/polyhaven/rocky_trail/rocky_trail_nor_gl_2k.jpg",
		0.1,
		0.0,
		0.0
	)
	var plateau_material := _make_polyhaven_surface_material(
		"plateau_rock",
		"res://assets/textures/polyhaven/red_mud_stones/red_mud_stones_diff_2k.jpg",
		"res://assets/textures/polyhaven/red_mud_stones/red_mud_stones_arm_2k.jpg",
		"res://assets/textures/polyhaven/red_mud_stones/red_mud_stones_nor_gl_2k.jpg",
		0.085,
		0.0,
		0.0
	)
	var pad_material := _make_polyhaven_triplanar_material(
		"landing_pad",
		"res://assets/textures/source/metal_plate_diff_2k.jpg",
		"res://assets/textures/source/metal_plate_arm_2k.jpg",
		"res://assets/textures/source/metal_plate_nor_gl_2k.jpg",
		0.42
	)
	var beacon_material := CrashworldStyle.emissive_material(material_cache, "flight_beacon", "5d4c3c", "d89a58", 1.1, 0.4, 0.06)

	var planet_shell := MeshInstance3D.new()
	planet_shell.name = "PlanetShell"
	var shell_mesh := SphereMesh.new()
	shell_mesh.radius = 860.0
	shell_mesh.height = 1720.0
	planet_shell.mesh = shell_mesh
	planet_shell.position = Vector3(0.0, -868.0, 0.0)
	planet_shell.material_override = plateau_material
	exterior_root.add_child(planet_shell)
	refs["planet_shell"] = planet_shell

	exterior_root.add_child(CrashworldKits.solid_box(Vector3(980.0, 18.0, 980.0), Vector3(0, -12.0, 0), rock_material, "PlanetMass"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(220.0, 10.0, 220.0), Vector3(0, -1.4, 0), plateau_material, "NearGroundReference"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(80.0, 4.0, 60.0), Vector3(0, 2.0, 56.0), plateau_material, "LandingMesa"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(22.0, 1.2, 22.0), Vector3(0, 4.8, 56.0), pad_material, "LandingPad"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(52.0, 5.0, 18.0), Vector3(0, 2.5, 22.0), rock_material, "ForwardShelf"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(26.0, 4.0, 26.0), Vector3(-34.0, 3.0, 30.0), plateau_material, "PortShelf"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(26.0, 4.0, 26.0), Vector3(34.0, 3.6, 18.0), plateau_material, "StarboardShelf"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(44.0, 18.0, 24.0), Vector3(-42.0, 9.0, 8.0), rock_material, "WestCliff"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(44.0, 18.0, 24.0), Vector3(42.0, 11.0, -10.0), rock_material, "EastCliff"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(28.0, 26.0, 18.0), Vector3(0.0, 13.0, -24.0), plateau_material, "CanyonGate"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(18.0, 30.0, 18.0), Vector3(-26.0, 16.0, -58.0), rock_material, "GateSpireA"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(18.0, 30.0, 18.0), Vector3(26.0, 18.0, -72.0), rock_material, "GateSpireB"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(56.0, 10.0, 24.0), Vector3(0.0, 8.0, -94.0), rock_material, "FarShelf"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(18.0, 0.9, 18.0), Vector3(18.0, 12.4, -26.0), pad_material, "HighPad"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(16.0, 0.9, 16.0), Vector3(-24.0, 9.1, -70.0), pad_material, "CanyonPad"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(12.0, 16.0, 140.0), Vector3(-34.0, 10.0, -82.0), plateau_material, "WestCanyonWall"))
	exterior_root.add_child(CrashworldKits.solid_box(Vector3(12.0, 18.0, 140.0), Vector3(34.0, 12.0, -90.0), plateau_material, "EastCanyonWall"))

	for i in range(8):
		var angle: float = TAU * float(i) / 8.0
		var radius: float = 280.0
		var x: float = cos(angle) * radius
		var z: float = sin(angle) * radius
		var y: float = -2.0 - abs(sin(angle * 0.5)) * 8.0
		var size := Vector3(42.0, 28.0 + float(i % 3) * 8.0, 30.0)
		exterior_root.add_child(CrashworldKits.solid_box(size, Vector3(x, y + size.y * 0.5, z), plateau_material, "HorizonMesa%d" % i))

	var storm_fog := FogVolume.new()
	storm_fog.name = "StormFront"
	storm_fog.position = Vector3(0.0, 18.0, -88.0)
	storm_fog.size = Vector3(110.0, 40.0, 90.0)
	var storm_material := FogMaterial.new()
	storm_material.density = 0.02
	storm_material.albedo = Color("7f6a5d")
	storm_fog.material = storm_material
	exterior_root.add_child(storm_fog)
	refs["storm_fog"] = storm_fog

	var megastructure := Node3D.new()
	megastructure.name = "Megastructure"
	megastructure.position = Vector3(0.0, 44.0, -162.0)
	landmarks_root.add_child(megastructure)
	megastructure.add_child(CrashworldKits.box_mesh(Vector3(18.0, 88.0, 18.0), Vector3(0, 0, 0), plateau_material, "CentralSpire"))
	megastructure.add_child(CrashworldKits.box_mesh(Vector3(64.0, 8.0, 10.0), Vector3(0, 28.0, 0), plateau_material, "CrossArm"))
	megastructure.add_child(CrashworldKits.box_mesh(Vector3(10.0, 42.0, 10.0), Vector3(-22.0, 4.0, 0), rock_material, "LeftButtress"))
	megastructure.add_child(CrashworldKits.box_mesh(Vector3(10.0, 42.0, 10.0), Vector3(22.0, 8.0, 0), rock_material, "RightButtress"))
	var crown := MeshInstance3D.new()
	crown.name = "CrownRing"
	var ring := TorusMesh.new()
	ring.inner_radius = 12.0
	ring.outer_radius = 14.0
	crown.mesh = ring
	crown.rotation_degrees.x = 90.0
	crown.position = Vector3(0.0, 52.0, 0.0)
	crown.material_override = beacon_material
	megastructure.add_child(crown)
	refs["megastructure"] = megastructure

	var lightning_light := DirectionalLight3D.new()
	lightning_light.name = "LightningFlash"
	lightning_light.rotation_degrees = Vector3(-72.0, 18.0, 0.0)
	lightning_light.light_color = Color("dce8ff")
	lightning_light.light_energy = 0.0
	lightning_light.shadow_enabled = false
	landmarks_root.add_child(lightning_light)
	refs["lightning_light"] = lightning_light

	landmarks_root.add_child(CrashworldKits.box_mesh(Vector3(1.8, 24.0, 1.8), Vector3(0.0, 18.0, -120.0), beacon_material, "BeaconTower"))
	landmarks_root.add_child(CrashworldKits.box_mesh(Vector3(0.35, 42.0, 0.35), Vector3(0.0, 21.0, -120.0), CrashworldStyle.tint_material(material_cache, "beacon_beam", "f2c8a0", 0.18), "BeaconBeam"))

	var beacon_light := OmniLight3D.new()
	beacon_light.name = "BeaconLight"
	beacon_light.position = Vector3(0.0, 22.0, -120.0)
	beacon_light.light_color = Color("f1bc82")
	beacon_light.light_energy = 3.0
	beacon_light.omni_range = 48.0
	landmarks_root.add_child(beacon_light)
	refs["beacon_light"] = beacon_light

	var pad_light := OmniLight3D.new()
	pad_light.name = "PadLight"
	pad_light.position = Vector3(0.0, 7.0, 56.0)
	pad_light.light_color = Color("92bed4")
	pad_light.light_energy = 1.0
	pad_light.omni_range = 22.0
	landmarks_root.add_child(pad_light)
	refs["pad_light"] = pad_light

	return refs

func _make_polyhaven_triplanar_material(id: String, albedo_path: String, arm_path: String, normal_path: String, texture_scale: float = 0.35) -> StandardMaterial3D:
	return _make_polyhaven_surface_material(id, albedo_path, arm_path, normal_path, texture_scale, 1.0, 1.0)

func _make_polyhaven_surface_material(id: String, albedo_path: String, arm_path: String, normal_path: String, texture_scale: float, metallic_scalar: float, metallic_texture_influence: float) -> StandardMaterial3D:
	if material_cache.has(id):
		return material_cache[id]
	var material := StandardMaterial3D.new()
	material.albedo_texture = _texture_from_file(albedo_path)
	var arm_tex: Texture2D = _texture_from_file(arm_path)
	material.ao_enabled = true
	material.ao_texture = arm_tex
	material.ao_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
	material.roughness_texture = arm_tex
	material.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
	material.metallic = metallic_scalar
	if metallic_texture_influence > 0.0:
		material.metallic_texture = arm_tex
		material.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE
	material.normal_enabled = true
	material.normal_texture = _texture_from_file(normal_path)
	material.normal_scale = 0.9
	material.uv1_triplanar = true
	material.uv1_world_triplanar = true
	material.uv1_scale = Vector3(texture_scale, texture_scale, texture_scale)
	material.roughness = 1.0
	material.cull_mode = BaseMaterial3D.CULL_BACK
	material_cache[id] = material
	return material

func _texture_from_file(resource_path: String) -> Texture2D:
	var absolute_path := ProjectSettings.globalize_path(resource_path)
	var image := Image.load_from_file(absolute_path)
	if image == null:
		return null
	return ImageTexture.create_from_image(image)

func _clear_root(root: Node) -> void:
	for child in root.get_children():
		child.queue_free()
