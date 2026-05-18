extends RefCounted
class_name CrashworldHUDController

const CrashworldWorldState = preload("res://scripts/core/world_state.gd")

var prompt_panel: Control
var prompt_text: RichTextLabel
var wake_overlay: ColorRect
var wake_text: RichTextLabel

func bind(prompt_panel_ref: Control, prompt_text_ref: RichTextLabel, wake_overlay_ref: ColorRect, wake_text_ref: RichTextLabel) -> void:
	prompt_panel = prompt_panel_ref
	prompt_text = prompt_text_ref
	wake_overlay = wake_overlay_ref
	wake_text = wake_text_ref
	_configure_immersion_ui()

func render(state: CrashworldWorldState, current_focus: InteractionPoint) -> void:
	if wake_overlay:
		wake_overlay.visible = state.phase == CrashworldWorldState.Phase.WAKE_UP and not state.wake_started

	var prompt := ""
	if current_focus and current_focus.is_active:
		prompt = "[center][font_size=17][color=#d3b08b][b]E[/b][/color] %s[/font_size]" % current_focus.prompt
		if current_focus.is_busy:
			prompt += "\n[font_size=14][color=#f0c79d]Hold steady... %d%%[/color][/font_size]" % int(state.active_progress * 100.0)
		elif current_focus.detail != "":
			prompt += "\n[font_size=13][color=#c0b1a4]%s[/color][/font_size]" % current_focus.detail
		prompt += "[/center]"
	elif state.ambient_hint_text != "":
		prompt = "[center][font_size=15][color=#bdaea1]%s[/color][/font_size][/center]" % state.ambient_hint_text

	if prompt_text:
		prompt_text.text = prompt
	if prompt_panel:
		prompt_panel.visible = prompt != ""

func set_wake_copy(title: String, body: String, input_hint: String) -> void:
	if wake_text == null:
		return
	wake_text.text = "[center][font_size=24][b]%s[/b][/font_size]\n\n[font_size=17]%s[/font_size]\n\n[font_size=16][color=#d3b08b]%s[/color][/font_size][/center]" % [title, body, input_hint]

func _configure_immersion_ui() -> void:
	if prompt_panel:
		prompt_panel.modulate = Color(1, 1, 1, 0.58)
	if wake_overlay:
		wake_overlay.color = Color(0.0118, 0.0078, 0.0118, 0.32)
