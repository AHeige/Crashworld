extends RefCounted
class_name CrashworldKits

static func solid_box(size: Vector3, position: Vector3, material: Material, node_name: String) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.name = node_name
	body.position = position
	var visual := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	visual.mesh = mesh
	visual.material_override = material
	body.add_child(visual)
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	collision.shape = shape
	body.add_child(collision)
	return body

static func box_mesh(size: Vector3, position: Vector3, material: Material, node_name: String) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	instance.name = node_name
	var mesh := BoxMesh.new()
	mesh.size = size
	instance.mesh = mesh
	instance.material_override = material
	instance.position = position
	return instance

static func tube_mesh(height: float, radius: float, position: Vector3, rotation_degrees: Vector3, material: Material, node_name: String) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	instance.name = node_name
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius * 1.05
	mesh.height = height
	instance.mesh = mesh
	instance.material_override = material
	instance.position = position
	instance.rotation_degrees = rotation_degrees
	return instance

static func wall_panel(size: Vector3, position: Vector3, material: Material, node_name: String, reinforced: bool = false) -> StaticBody3D:
	var root := solid_box(size, position, material, node_name)
	if reinforced:
		var brace_a := box_mesh(Vector3(size.x * 0.08, size.y * 0.92, size.z * 1.02), Vector3(-size.x * 0.28, 0, 0), material, "BraceA")
		var brace_b := box_mesh(Vector3(size.x * 0.08, size.y * 0.92, size.z * 1.02), Vector3(size.x * 0.28, 0, 0), material, "BraceB")
		root.add_child(brace_a)
		root.add_child(brace_b)
	return root

static func floor_plate(size: Vector3, position: Vector3, material: Material, node_name: String, lip_material: Material = null) -> StaticBody3D:
	var root := solid_box(size, position, material, node_name)
	if lip_material:
		root.add_child(box_mesh(Vector3(size.x * 0.98, size.y * 0.35, size.z * 0.08), Vector3(0, size.y * 0.52, size.z * 0.38), lip_material, "LipNorth"))
		root.add_child(box_mesh(Vector3(size.x * 0.98, size.y * 0.35, size.z * 0.08), Vector3(0, size.y * 0.52, -size.z * 0.38), lip_material, "LipSouth"))
	return root

static func support_frame(size: Vector3, position: Vector3, material: Material, node_name: String) -> Node3D:
	var root := Node3D.new()
	root.name = node_name
	root.position = position
	root.add_child(box_mesh(Vector3(size.x, size.y * 0.08, size.z), Vector3(0, size.y * 0.46, 0), material, "Top"))
	root.add_child(box_mesh(Vector3(size.x * 0.12, size.y, size.z * 0.12), Vector3(-size.x * 0.42, 0, 0), material, "Left"))
	root.add_child(box_mesh(Vector3(size.x * 0.12, size.y * 0.9, size.z * 0.12), Vector3(size.x * 0.42, -size.y * 0.05, 0), material, "Right"))
	return root

static func cable_bundle(position: Vector3, material: Material, node_name: String, count: int = 4, length: float = 1.8) -> Node3D:
	var root := Node3D.new()
	root.name = node_name
	root.position = position
	for i in range(count):
		var cable := MeshInstance3D.new()
		cable.name = "Cable%d" % i
		var mesh := CylinderMesh.new()
		mesh.top_radius = 0.024
		mesh.bottom_radius = 0.028
		mesh.height = length + i * 0.1
		cable.mesh = mesh
		cable.material_override = material
		cable.position = Vector3(i * 0.08, 0, -i * 0.06)
		cable.rotation_degrees.z = -66.0 + i * 4.0
		root.add_child(cable)
	return root

static func ladder(position: Vector3, material: Material, node_name: String, height: float = 2.1) -> Node3D:
	var root := Node3D.new()
	root.name = node_name
	root.position = position
	root.add_child(box_mesh(Vector3(0.28, height, 0.28), Vector3(-0.38, 0, 0), material, "PostA"))
	root.add_child(box_mesh(Vector3(0.28, height, 0.28), Vector3(0.38, 0, 0), material, "PostB"))
	for i in range(3):
		root.add_child(box_mesh(Vector3(1.0, 0.14, 0.14), Vector3(0, height * 0.35 - i * 0.42, 0), material, "Rung%d" % i))
	return root

static func burn_scar(size: Vector3, position: Vector3, material: Material, node_name: String) -> MeshInstance3D:
	return box_mesh(size, position, material, node_name)

static func fire_cluster(position: Vector3, size: float, glow_materials: Array[Material], light_color: Color, light_energy: float, node_name: String) -> Node3D:
	var root := Node3D.new()
	root.name = node_name
	root.position = position
	root.set_meta("base_scale", size)
	for i in range(glow_materials.size()):
		var flame := MeshInstance3D.new()
		flame.name = "Flame%d" % i
		var mesh := SphereMesh.new()
		(mesh as SphereMesh).radius = 0.22 + i * 0.06
		(mesh as SphereMesh).height = 0.55 + i * 0.18
		flame.mesh = mesh
		flame.material_override = glow_materials[i]
		flame.position = Vector3((i - 1) * 0.12, 0.18 + i * 0.16, -0.02 * i)
		flame.scale = Vector3.ONE * (size * (1.0 - i * 0.12))
		root.add_child(flame)
	var fire_light := OmniLight3D.new()
	fire_light.name = "FireLight"
	fire_light.light_color = light_color
	fire_light.light_energy = light_energy
	fire_light.omni_range = 4.8 * size
	fire_light.position = Vector3(0, 0.65 * size, 0)
	root.add_child(fire_light)
	return root

static func animate_fire_cluster(cluster: Node3D, pulse: float, target_strength: float) -> void:
	if cluster == null:
		return
	cluster.visible = target_strength > 0.01
	var base_scale: float = cluster.get_meta("base_scale", 1.0)
	for child in cluster.get_children():
		if child is MeshInstance3D and child.name.begins_with("Flame"):
			var flame_index := int(child.name.trim_prefix("Flame"))
			var flicker := 0.88 + pulse * (0.32 - flame_index * 0.05)
			child.scale = Vector3.ONE * (base_scale * (1.0 - flame_index * 0.12) * max(target_strength, 0.01) * flicker)
		elif child is OmniLight3D and child.name == "FireLight":
			child.light_energy = (1.4 + pulse * 0.9) * target_strength
