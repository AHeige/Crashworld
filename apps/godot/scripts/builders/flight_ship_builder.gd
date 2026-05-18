extends RefCounted
class_name CrashworldFlightShipBuilder

const CrashworldStyle = preload("res://scripts/world_style.gd")
const CrashworldKits = preload("res://scripts/world_kits.gd")

var material_cache: Dictionary = {}

func build(visuals_root: Node3D, head: Node3D) -> Dictionary:
	_clear_root(visuals_root)

	var refs := {}
	var hull_material := _make_ambientcg_triplanar_material(
		"hull_metal",
		"res://assets/textures/extracted/Metal049A/Metal049A_2K-JPG_Color.jpg",
		"res://assets/textures/extracted/Metal049A/Metal049A_2K-JPG_Roughness.jpg",
		"res://assets/textures/extracted/Metal049A/Metal049A_2K-JPG_Metalness.jpg",
		"res://assets/textures/extracted/Metal049A/Metal049A_2K-JPG_NormalGL.jpg",
		0.38
	)
	var frame_material := _make_ambientcg_triplanar_material(
		"frame_metal",
		"res://assets/textures/extracted/Metal053C/Metal053C_2K-JPG_Color.jpg",
		"res://assets/textures/extracted/Metal053C/Metal053C_2K-JPG_Roughness.jpg",
		"res://assets/textures/extracted/Metal053C/Metal053C_2K-JPG_Metalness.jpg",
		"res://assets/textures/extracted/Metal053C/Metal053C_2K-JPG_NormalGL.jpg",
		0.46
	)
	var floor_material := _make_polyhaven_triplanar_material(
		"floor_plate",
		"res://assets/textures/source/metal_plate_diff_2k.jpg",
		"res://assets/textures/source/metal_plate_arm_2k.jpg",
		"res://assets/textures/source/metal_plate_nor_gl_2k.jpg",
		0.28
	)
	var glass_material := CrashworldStyle.glass_material(material_cache)
	var emissive_cyan := CrashworldStyle.emissive_material(material_cache, "hud_cyan", "4a5459", "85bace", 0.65, 0.4, 0.12)
	var emissive_amber := CrashworldStyle.emissive_material(material_cache, "hud_amber", "5f4537", "d68a4b", 0.9, 0.45, 0.08)

	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(1.8, 0.24, 3.8), Vector3(0, -0.58, 0.45), floor_material, "CockpitFloor"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(2.4, 0.18, 0.72), Vector3(0, -0.34, 2.32), hull_material, "NoseDeck"))
	visuals_root.add_child(CrashworldKits.support_frame(Vector3(2.2, 1.9, 0.18), Vector3(0, 0.12, 0.65), frame_material, "CanopyFrame"))
	var canopy := CrashworldKits.box_mesh(Vector3(2.05, 1.25, 0.12), Vector3(0, 0.52, 1.28), glass_material, "CanopyGlass")
	canopy.rotation_degrees.x = -22.0
	visuals_root.add_child(canopy)
	var chin_glass := CrashworldKits.box_mesh(Vector3(1.36, 0.74, 0.12), Vector3(0, -0.24, 1.82), glass_material, "ChinGlass")
	chin_glass.rotation_degrees.x = 54.0
	visuals_root.add_child(chin_glass)
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.48, 0.28, 2.8), Vector3(-1.06, -0.32, 0.68), frame_material, "PortRail"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.48, 0.28, 2.8), Vector3(1.06, -0.32, 0.68), frame_material, "StarboardRail"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.84, 0.72, 0.84), Vector3(0, -0.28, -0.78), hull_material, "SeatBack"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.92, 0.24, 0.82), Vector3(0, -0.62, -0.42), frame_material, "SeatBase"))

	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.78, 0.42, 0.84), Vector3(-0.82, -0.32, 0.24), frame_material, "PortConsole"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.78, 0.42, 0.84), Vector3(0.82, -0.32, 0.24), frame_material, "StarboardConsole"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.96, 0.18, 0.34), Vector3(0, -0.34, 0.94), emissive_cyan, "ForwardPanel"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.26, 0.12, 0.26), Vector3(-0.34, -0.12, 0.84), emissive_amber, "AmberToggle"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.26, 0.12, 0.26), Vector3(0.35, -0.14, 0.84), emissive_cyan, "CyanToggle"))

	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.22, 0.18, 3.8), Vector3(-1.64, -0.25, 0.2), hull_material, "PortHull"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(0.22, 0.18, 3.8), Vector3(1.64, -0.25, 0.2), hull_material, "StarboardHull"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(3.9, 0.12, 0.42), Vector3(0, -0.36, -0.9), hull_material, "WingRoot"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(1.25, 0.18, 1.1), Vector3(-2.1, -0.28, -0.65), frame_material, "PortWingTip"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(1.25, 0.18, 1.1), Vector3(2.1, -0.28, -0.65), frame_material, "StarboardWingTip"))
	visuals_root.add_child(CrashworldKits.box_mesh(Vector3(1.55, 0.45, 0.62), Vector3(0, -0.22, -1.86), frame_material, "EngineBlock"))

	var engine_port := _make_engine_light("EnginePort", Vector3(-0.44, -0.16, -2.08))
	var engine_starboard := _make_engine_light("EngineStarboard", Vector3(0.44, -0.16, -2.08))
	visuals_root.add_child(engine_port)
	visuals_root.add_child(engine_starboard)
	refs["engine_port"] = engine_port
	refs["engine_starboard"] = engine_starboard

	head.position = Vector3(0, 0.12, -0.32)
	return refs

func _make_engine_light(name: String, position: Vector3) -> OmniLight3D:
	var light := OmniLight3D.new()
	light.name = name
	light.position = position
	light.light_color = Color("a0d2ee")
	light.light_energy = 0.4
	light.omni_range = 3.0
	return light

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

func _clear_root(root: Node) -> void:
	for child in root.get_children():
		child.queue_free()
