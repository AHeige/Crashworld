extends RefCounted
class_name CrashworldFlightHUDController

const CrashworldFlightState = preload("res://scripts/core/flight_state.gd")

var prompt_panel: Control
var prompt_text: RichTextLabel
var status_panel: Control
var status_text: RichTextLabel
var yaw_panel: Control
var yaw_text: RichTextLabel
var wake_overlay: ColorRect
var wake_text: RichTextLabel

func bind(prompt_panel_ref: Control, prompt_text_ref: RichTextLabel, status_panel_ref: Control, status_text_ref: RichTextLabel, yaw_panel_ref: Control, yaw_text_ref: RichTextLabel, wake_overlay_ref: ColorRect, wake_text_ref: RichTextLabel) -> void:
	prompt_panel = prompt_panel_ref
	prompt_text = prompt_text_ref
	status_panel = status_panel_ref
	status_text = status_text_ref
	yaw_panel = yaw_panel_ref
	yaw_text = yaw_text_ref
	wake_overlay = wake_overlay_ref
	wake_text = wake_text_ref
	_configure()

func render(state: CrashworldFlightState) -> void:
	if wake_overlay:
		wake_overlay.visible = not state.controls_engaged
	if prompt_panel and prompt_text:
		var prompt := ""
		if state.ambient_hint_text != "":
			prompt = "[center][font_size=15][color=#c7b8a8]%s[/color][/font_size][/center]" % state.ambient_hint_text
		prompt_text.text = prompt
		prompt_panel.visible = prompt != ""

	if status_panel and status_text:
		status_panel.visible = state.controls_engaged
		status_text.text = "[font_size=15][b]FLT[/b][/font_size]\n[font_size=13]SPD  [b]%03d[/b] m/s\nALT  [b]%03d[/b] m\nV/S  [b]%+03d[/b] m/s\nTHR  [b]%02d[/b]%%\nAST  [b]%s[/b]%s[/font_size]" % [
			int(round(state.speed_mps)),
			int(round(state.altitude_m)),
			int(round(state.vertical_speed_mps)),
			int(round(state.throttle_normalized * 100.0)),
			"ON" if state.flight_assist else "OFF",
			"\nBST  [b]ON[/b]" if state.boost_active else ""
		]

	if yaw_panel and yaw_text:
		yaw_panel.visible = state.controls_engaged
		yaw_text.text = _yaw_markup(state.yaw_rate_dps)

func set_boot_copy(title: String, body: String, controls: String) -> void:
	if wake_text == null:
		return
	wake_text.text = "[center][font_size=24][b]%s[/b][/font_size]\n\n[font_size=16]%s[/font_size]\n\n[font_size=15][color=#d3b08b]%s[/color][/font_size][/center]" % [title, body, controls]

func _configure() -> void:
	if prompt_panel:
		prompt_panel.modulate = Color(1, 1, 1, 0.52)
	if status_panel:
		status_panel.visible = false
		status_panel.modulate = Color(1, 1, 1, 0.42)
	if yaw_panel:
		yaw_panel.visible = false
		yaw_panel.modulate = Color(1, 1, 1, 0.38)
	if wake_overlay:
		wake_overlay.color = Color(0.0118, 0.0078, 0.0118, 0.28)

func _yaw_markup(yaw_rate_dps: float) -> String:
	var clamped_rate: float = clamp(yaw_rate_dps, -18.0, 18.0)
	var normalized: float = (clamped_rate + 18.0) / 36.0
	var slots: int = 17
	var marker_index: int = clamp(int(round(normalized * float(slots - 1))), 0, slots - 1)
	var scale := ""
	for i in range(slots):
		if i == marker_index:
			scale += "●"
		elif i == int(slots / 2):
			scale += "│"
		else:
			scale += "—"
	return "[center][font_size=14][color=#b7a896]GIR[/color][/font_size]\n[font_size=18]%s[/font_size]\n[font_size=13][color=#d7cec3]%+.1f°/s[/color][/font_size][/center]" % [scale, yaw_rate_dps]
