extends Area3D
class_name InteractionPoint

signal interaction_started(point: InteractionPoint)
signal interaction_progress(point: InteractionPoint, progress: float)
signal interaction_finished(point: InteractionPoint)

@export var interaction_id: StringName
@export var prompt: String = ""
@export_multiline var detail: String = ""
@export var duration_seconds: float = 1.0
@export var single_use: bool = true

var is_active: bool = true
var is_busy: bool = false

func get_hint() -> Dictionary:
	return {
		"id": String(interaction_id),
		"prompt": prompt,
		"detail": detail,
		"active": is_active,
		"busy": is_busy
	}

func set_active(value: bool) -> void:
	is_active = value
	monitorable = value
	monitoring = value

func try_interact() -> void:
	if not is_active or is_busy:
		return
	is_busy = true
	interaction_started.emit(self)
	var tween := create_tween()
	tween.tween_method(_emit_progress, 0.0, 1.0, duration_seconds)
	await tween.finished
	is_busy = false
	if single_use:
		set_active(false)
	_emit_progress(1.0)
	interaction_finished.emit(self)

func _emit_progress(value: float) -> void:
	interaction_progress.emit(self, value)
