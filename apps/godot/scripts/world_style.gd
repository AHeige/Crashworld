extends RefCounted
class_name CrashworldStyle

const VISUAL_LANGUAGE := {
	"identity": "brutal industrial sci-fi",
	"surface_age": "weather-worn modular engineering",
	"palette": "charcoal, ash umber, scorched amber, dusty cyan",
	"target": "playable science-fiction concept art"
}

static func material(cache: Dictionary, id: String, color_hex: String, roughness: float, metallic: float) -> StandardMaterial3D:
	if cache.has(id):
		return cache[id]
	var result := StandardMaterial3D.new()
	result.albedo_color = Color(color_hex)
	result.roughness = roughness
	result.metallic = metallic
	cache[id] = result
	return result

static func emissive_material(cache: Dictionary, id: String, color_hex: String, emission_hex: String, energy: float, roughness: float = 0.72, metallic: float = 0.08) -> StandardMaterial3D:
	if cache.has(id):
		return cache[id]
	var result := material(cache, "%s_base" % id, color_hex, roughness, metallic).duplicate()
	result.emission_enabled = energy > 0.0
	result.emission = Color(emission_hex)
	result.emission_energy_multiplier = energy
	cache[id] = result
	return result

static func tint_material(cache: Dictionary, id: String, color_hex: String, alpha: float) -> StandardMaterial3D:
	if cache.has(id):
		return cache[id]
	var result := StandardMaterial3D.new()
	result.albedo_color = Color(color_hex)
	result.albedo_color.a = alpha
	result.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	result.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	cache[id] = result
	return result

static func glow_material(cache: Dictionary, id: String, color_hex: String, alpha: float, emission_hex: String, energy: float) -> StandardMaterial3D:
	if cache.has(id):
		return cache[id]
	var result := StandardMaterial3D.new()
	result.albedo_color = Color(color_hex)
	result.albedo_color.a = alpha
	result.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	result.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	result.emission_enabled = true
	result.emission = Color(emission_hex)
	result.emission_energy_multiplier = energy
	cache[id] = result
	return result

static func glass_material(cache: Dictionary) -> StandardMaterial3D:
	var id := "glass_canopy"
	if cache.has(id):
		return cache[id]
	var result := StandardMaterial3D.new()
	result.albedo_color = Color(0.76, 0.86, 0.95, 0.14)
	result.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	result.roughness = 0.08
	result.metallic = 0.0
	cache[id] = result
	return result

static func family(cache: Dictionary) -> Dictionary:
	return {
		"painted_hull": material(cache, "painted_hull", "655149", 0.86, 0.14),
		"structural_alloy": material(cache, "structural_alloy", "56413a", 0.9, 0.08),
		"service_metal": material(cache, "service_metal", "403537", 0.9, 0.08),
		"panel_composite": material(cache, "panel_composite", "68707a", 0.6, 0.2),
		"ash_rock": material(cache, "ash_rock", "3f2a22", 1.0, 0.02),
		"cliff_rock": material(cache, "cliff_rock", "241919", 1.0, 0.02),
		"warning_emissive": emissive_material(cache, "warning_emissive", "5a4034", "d46c39", 0.8),
		"utility_emissive": emissive_material(cache, "utility_emissive", "6c5850", "8fb5cc", 0.45),
		"fire_emissive": emissive_material(cache, "fire_emissive", "452016", "ff6b28", 2.1, 0.64, 0.04),
		"canopy_glass": glass_material(cache),
		"atmosphere_overlay": tint_material(cache, "atmosphere_overlay", "f2c8a9", 0.1)
	}
