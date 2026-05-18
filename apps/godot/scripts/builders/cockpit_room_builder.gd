extends RefCounted
class_name CrashworldCockpitRoomBuilder

const CrashworldStyle = preload("res://scripts/world_style.gd")
const CrashworldKits = preload("res://scripts/world_kits.gd")
const InteractionPoint = preload("res://scripts/interaction_point.gd")

var material_cache: Dictionary = {}

func build(cockpit_root: Node3D, interactives_root: Node3D, signals_root: Node3D) -> Dictionary:
	_clear_root(cockpit_root)
	_clear_root(interactives_root)
	_clear_root(signals_root)

	var refs := {
		"spawn_position": Vector3(-0.9, 2.4, 1.18),
		"spawn_yaw": deg_to_rad(153.0),
		"spawn_pitch": deg_to_rad(-6.0),
		"spawn_points": [
			{
				"position": Vector3(-0.9, 2.4, 1.18),
				"yaw": deg_to_rad(153.0),
				"pitch": deg_to_rad(-6.0)
			},
			{
				"position": Vector3(0.65, 2.4, 1.35),
				"yaw": deg_to_rad(178.0),
				"pitch": deg_to_rad(-4.0)
			},
			{
				"position": Vector3(-1.85, 2.4, -0.25),
				"yaw": deg_to_rad(132.0),
				"pitch": deg_to_rad(-3.0)
			},
			{
				"position": Vector3(1.55, 2.4, -0.2),
				"yaw": deg_to_rad(205.0),
				"pitch": deg_to_rad(-2.0)
			}
		],
		"ship_anchor": Vector3(0.65, 1.0, 0.2),
		"signal_anchor": Vector3(7.5, 2.8, -8.4)
	}

	var hull_material := _make_ambientcg_triplanar_material(
		"hull_metal",
		"res://assets/textures/extracted/Metal049A/Metal049A_2K-JPG_Color.jpg",
		"res://assets/textures/extracted/Metal049A/Metal049A_2K-JPG_Roughness.jpg",
		"res://assets/textures/extracted/Metal049A/Metal049A_2K-JPG_Metalness.jpg",
		"res://assets/textures/extracted/Metal049A/Metal049A_2K-JPG_NormalGL.jpg",
		0.42
	)
	var frame_material := _make_ambientcg_triplanar_material(
		"frame_metal",
		"res://assets/textures/extracted/Metal053C/Metal053C_2K-JPG_Color.jpg",
		"res://assets/textures/extracted/Metal053C/Metal053C_2K-JPG_Roughness.jpg",
		"res://assets/textures/extracted/Metal053C/Metal053C_2K-JPG_Metalness.jpg",
		"res://assets/textures/extracted/Metal053C/Metal053C_2K-JPG_NormalGL.jpg",
		0.48
	)
	var floor_material := _make_polyhaven_triplanar_material(
		"cockpit_floor",
		"res://assets/textures/source/metal_plate_diff_2k.jpg",
		"res://assets/textures/source/metal_plate_arm_2k.jpg",
		"res://assets/textures/source/metal_plate_nor_gl_2k.jpg",
		0.32
	)
	var burn_material := CrashworldStyle.tint_material(material_cache, "burn_overlay", "0e0b0b", 0.92)
	var glow_warning := CrashworldStyle.glow_material(material_cache, "warning_glow", "6b2f1d", 0.9, "f06c2a", 1.9)
	var glow_foam := CrashworldStyle.glow_material(material_cache, "foam_glow", "6d8a91", 0.48, "a6d6db", 0.35)
	var glass_material := CrashworldStyle.glass_material(material_cache)

	cockpit_root.add_child(CrashworldKits.floor_plate(Vector3(6.8, 0.3, 6.2), Vector3(0, 0.0, 0), floor_material, "CockpitFloor", frame_material))
	cockpit_root.add_child(CrashworldKits.wall_panel(Vector3(6.8, 3.9, 0.28), Vector3(0, 1.95, -2.95), hull_material, "BackWall", true))
	cockpit_root.add_child(CrashworldKits.wall_panel(Vector3(0.3, 3.6, 5.6), Vector3(-3.25, 1.8, -0.1), hull_material, "PortWall", true))
	cockpit_root.add_child(CrashworldKits.wall_panel(Vector3(0.3, 3.6, 5.6), Vector3(3.25, 1.8, -0.1), hull_material, "StarboardWall", true))
	cockpit_root.add_child(CrashworldKits.support_frame(Vector3(6.2, 3.6, 0.4), Vector3(0, 1.8, 2.45), frame_material, "ForwardFrame"))

	var canopy := CrashworldKits.box_mesh(Vector3(5.6, 2.2, 0.18), Vector3(0, 2.25, 2.72), glass_material, "CanopyGlass")
	canopy.rotation_degrees.x = -8.0
	cockpit_root.add_child(canopy)

	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(2.2, 0.9, 1.0), Vector3(-1.6, 0.72, 1.0), frame_material, "PortConsole"))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(1.8, 0.84, 0.92), Vector3(1.55, 0.7, 0.95), frame_material, "StarboardConsole"))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(1.7, 1.2, 1.1), Vector3(-0.55, 0.66, 0.35), hull_material, "BurnedSeatBase"))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(1.15, 1.35, 0.34), Vector3(-0.55, 1.4, 0.05), hull_material, "BurnedSeatBack"))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(1.25, 1.85, 0.82), Vector3(2.24, 1.08, -0.9), frame_material, "ServiceLocker"))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(0.95, 0.46, 0.62), Vector3(-2.0, 0.26, -1.28), frame_material, "FoamCase"))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(1.08, 0.78, 0.82), Vector3(1.55, 0.42, 1.12), hull_material, "BatteryHousing"))

	cockpit_root.add_child(CrashworldKits.cable_bundle(Vector3(-1.2, 1.42, 1.55), frame_material, "HangingCables", 5, 1.8))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(1.42, 0.12, 0.16), Vector3(-0.9, 0.11, 0.6), frame_material, "FloorCable"))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(0.74, 0.08, 0.08), Vector3(-0.35, 1.1, 0.42), glow_warning, "LiveLine"))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(0.54, 0.06, 0.06), Vector3(0.85, 1.0, -0.68), glow_foam, "CoolantLeak"))
	cockpit_root.add_child(CrashworldKits.burn_scar(Vector3(2.1, 0.04, 1.68), Vector3(-0.72, 0.03, 0.44), burn_material, "BurnScar"))

	var hatch_frame := CrashworldKits.support_frame(Vector3(1.9, 2.7, 0.3), Vector3(2.55, 1.4, 0.08), frame_material, "HatchFrame")
	cockpit_root.add_child(hatch_frame)
	var hatch_panel := CrashworldKits.solid_box(Vector3(0.22, 2.12, 1.26), Vector3(2.54, 1.22, 0.08), hull_material, "HatchPanel")
	cockpit_root.add_child(hatch_panel)
	refs["hatch_panel"] = hatch_panel
	cockpit_root.add_child(CrashworldKits.tube_mesh(0.42, 0.06, Vector3(2.04, 1.18, 0.08), Vector3(90, 0, 0), frame_material, "HatchCrank"))
	cockpit_root.add_child(CrashworldKits.box_mesh(Vector3(0.3, 0.14, 0.8), Vector3(2.94, 0.08, 0.08), frame_material, "ThresholdLip"))

	var signal_spire := CrashworldKits.box_mesh(Vector3(1.2, 7.6, 1.2), Vector3(7.5, 3.8, -8.4), frame_material, "SignalSpire")
	signals_root.add_child(signal_spire)
	signals_root.add_child(CrashworldKits.box_mesh(Vector3(0.24, 10.2, 0.24), Vector3(7.5, 5.1, -8.4), CrashworldStyle.tint_material(material_cache, "spire_beam", "e1a975", 0.18), "SignalBeam"))

	var cockpit_fire_cluster := CrashworldKits.fire_cluster(Vector3(-0.68, 0.2, 0.52), 0.95, [glow_warning, glow_warning, CrashworldStyle.glow_material(material_cache, "warning_glow_b", "b94f1b", 0.8, "ff9a42", 2.1)], Color("ff8a40"), 1.5, "CockpitFire")
	cockpit_root.add_child(cockpit_fire_cluster)
	refs["cockpit_fire_cluster"] = cockpit_fire_cluster

	var cockpit_smoke := _make_fog_volume("CockpitSmoke", Vector3(-0.2, 1.2, 0.4), Vector3(5.2, 2.8, 4.2), 0.19, Color("6e5748"))
	cockpit_root.add_child(cockpit_smoke)
	refs["cockpit_smoke_volume"] = cockpit_smoke

	var red_light := OmniLight3D.new()
	red_light.name = "CockpitRed"
	red_light.light_color = Color("bf4d33")
	red_light.light_energy = 2.4
	red_light.omni_range = 7.4
	red_light.position = Vector3(0.0, 2.45, -0.3)
	cockpit_root.add_child(red_light)
	refs["cockpit_red_light"] = red_light

	var white_light := OmniLight3D.new()
	white_light.name = "CockpitWhite"
	white_light.light_color = Color("c5d6df")
	white_light.light_energy = 0.18
	white_light.omni_range = 6.8
	white_light.position = Vector3(0.2, 2.1, 0.9)
	cockpit_root.add_child(white_light)
	refs["cockpit_white_light"] = white_light

	var cable_light := OmniLight3D.new()
	cable_light.name = "CableGlow"
	cable_light.light_color = Color("ff7d3f")
	cable_light.light_energy = 2.7
	cable_light.omni_range = 4.8
	cable_light.position = Vector3(-0.42, 1.12, 0.56)
	cockpit_root.add_child(cable_light)
	refs["cable_glow"] = cable_light

	var pressure_light := OmniLight3D.new()
	pressure_light.name = "PressureLeak"
	pressure_light.light_color = Color("a9d8df")
	pressure_light.light_energy = 1.0
	pressure_light.omni_range = 3.4
	pressure_light.position = Vector3(0.92, 1.02, -0.74)
	cockpit_root.add_child(pressure_light)
	refs["pressure_leak_light"] = pressure_light

	var release_light := OmniLight3D.new()
	release_light.name = "HatchRelease"
	release_light.light_color = Color("d49b65")
	release_light.light_energy = 0.0
	release_light.omni_range = 4.6
	release_light.position = Vector3(2.72, 1.66, 0.08)
	cockpit_root.add_child(release_light)
	refs["hatch_release_light"] = release_light

	var threshold_spot := SpotLight3D.new()
	threshold_spot.name = "ThresholdSpot"
	threshold_spot.light_color = Color("d0ab83")
	threshold_spot.light_energy = 0.0
	threshold_spot.spot_range = 8.0
	threshold_spot.spot_angle = 26.0
	threshold_spot.position = Vector3(2.5, 2.6, 0.08)
	threshold_spot.rotation_degrees = Vector3(-52.0, 78.0, 0.0)
	cockpit_root.add_child(threshold_spot)
	refs["threshold_spot"] = threshold_spot

	var foam_light := OmniLight3D.new()
	foam_light.name = "EmergencyFoam"
	foam_light.light_color = Color("a4d5dd")
	foam_light.light_energy = 0.0
	foam_light.omni_range = 2.8
	foam_light.position = Vector3(-1.8, 0.32, -1.18)
	cockpit_root.add_child(foam_light)
	refs["emergency_foam_light"] = foam_light

	for point in _build_interactions():
		interactives_root.add_child(point)

	return refs

func _build_interactions() -> Array[InteractionPoint]:
	var result: Array[InteractionPoint] = []
	result.append(_make_interaction("power_cable", "Smother the cockpit fire", "Emergency foam can kill the burning seat and the live line spitting into it.", 1.6, Vector3(-0.9, 0.86, 0.58)))
	result.append(_make_interaction("aux_battery", "Reroute the auxiliary battery", "The backup cell has jumped loose in its housing. It needs a hard reseat.", 1.5, Vector3(1.42, 0.92, 0.82)))
	result.append(_make_interaction("coolant_seal", "Seal the coolant leak", "The manifold is blowing cold vapor across the forward brace.", 1.4, Vector3(1.25, 1.0, -0.75)))
	result.append(_make_interaction("emergency_restart", "Restart emergency systems", "If the fire is out and the seals hold, the utility spine might wake.", 2.0, Vector3(0.0, 1.0, -1.05)))
	var hatch := _make_interaction("hatch_wheel", "Crank the jammed hatch", "Do not leave yet. Finish stabilizing the cockpit first.", 2.6, Vector3(2.05, 1.1, 0.15))
	hatch.set_active(false)
	result.append(hatch)
	return result

func _clear_root(root: Node) -> void:
	for child in root.get_children():
		child.queue_free()

func _make_interaction(id: StringName, prompt: String, detail: String, duration: float, position: Vector3) -> InteractionPoint:
	var point := InteractionPoint.new()
	point.interaction_id = id
	point.prompt = prompt
	point.detail = detail
	point.duration_seconds = duration
	point.position = position
	var shape := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = 0.55
	shape.shape = sphere
	point.add_child(shape)

	var marker := MeshInstance3D.new()
	var mesh := CylinderMesh.new()
	mesh.top_radius = 0.05
	mesh.bottom_radius = 0.16
	mesh.height = 0.8
	marker.mesh = mesh
	marker.position = Vector3(0, 0.42, 0)
	marker.material_override = CrashworldStyle.emissive_material(material_cache, "prompt_marker_%s" % String(id), "f0d8bf", "ce8d58", 1.2)
	point.add_child(marker)
	return point

func _make_fog_volume(name: String, position: Vector3, size: Vector3, density: float, albedo: Color) -> FogVolume:
	var fog := FogVolume.new()
	fog.name = name
	fog.position = position
	fog.size = size
	var material := FogMaterial.new()
	material.density = density
	material.albedo = albedo
	fog.material = material
	return fog

func _texture_from_file(resource_path: String) -> Texture2D:
	var absolute_path := ProjectSettings.globalize_path(resource_path)
	var image := Image.load_from_file(absolute_path)
	if image == null:
		return null
	return ImageTexture.create_from_image(image)

func _make_ambientcg_triplanar_material(id: String, albedo_path: String, roughness_path: String, metalness_path: String, normal_path: String, texture_scale: float = 0.5) -> StandardMaterial3D:
	if material_cache.has(id):
		return material_cache[id]
	var material := StandardMaterial3D.new()
	material.albedo_texture = _texture_from_file(albedo_path)
	material.roughness_texture = _texture_from_file(roughness_path)
	material.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
	material.metallic = 1.0
	material.metallic_texture = _texture_from_file(metalness_path)
	material.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
	material.normal_enabled = true
	material.normal_texture = _texture_from_file(normal_path)
	material.uv1_triplanar = true
	material.uv1_world_triplanar = true
	material.uv1_scale = Vector3(texture_scale, texture_scale, texture_scale)
	material_cache[id] = material
	return material

func _make_polyhaven_triplanar_material(id: String, albedo_path: String, arm_path: String, normal_path: String, texture_scale: float = 0.35) -> StandardMaterial3D:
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
	material.metallic = 1.0
	material.metallic_texture = arm_tex
	material.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE
	material.normal_enabled = true
	material.normal_texture = _texture_from_file(normal_path)
	material.uv1_triplanar = true
	material.uv1_world_triplanar = true
	material.uv1_scale = Vector3(texture_scale, texture_scale, texture_scale)
	material.roughness = 1.0
	material_cache[id] = material
	return material
