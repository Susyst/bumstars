class_name Controls
extends RefCounted
## The key, mouse and gamepad bindings, in one table.

const KEYS := {
	"move_forward": [KEY_W, KEY_UP], "move_back": [KEY_S, KEY_DOWN], "move_left": [KEY_A, KEY_LEFT], "move_right": [KEY_D, KEY_RIGHT],
	"jump": [KEY_SPACE], "dodge": [KEY_SHIFT], "super": [KEY_Q], "leave": [KEY_H],
	"interact": [KEY_E], "gear": [KEY_TAB, KEY_I], "skills": [KEY_K],
}
const PAD_BUTTONS := {"jump": JOY_BUTTON_A, "dodge": JOY_BUTTON_B, "super": JOY_BUTTON_Y, "attack": JOY_BUTTON_RIGHT_SHOULDER, "leave": JOY_BUTTON_BACK, "interact": JOY_BUTTON_X}
const STICK := {"move_left": [JOY_AXIS_LEFT_X, -1.0], "move_right": [JOY_AXIS_LEFT_X, 1.0], "move_forward": [JOY_AXIS_LEFT_Y, -1.0], "move_back": [JOY_AXIS_LEFT_Y, 1.0]}

static func register() -> void:
	for action: String in KEYS.keys() + ["attack"]:
		if not InputMap.has_action(action):
			InputMap.add_action(action, 0.25)
	for action: String in KEYS:
		for key: Key in KEYS[action]:
			var event := InputEventKey.new()
			event.physical_keycode = key
			InputMap.action_add_event(action, event)
	for action: String in PAD_BUTTONS:
		var event := InputEventJoypadButton.new()
		event.button_index = PAD_BUTTONS[action]
		InputMap.action_add_event(action, event)
	for action: String in STICK:
		var event := InputEventJoypadMotion.new()
		event.axis = STICK[action][0]
		event.axis_value = STICK[action][1]
		InputMap.action_add_event(action, event)
	var click := InputEventMouseButton.new()
	click.button_index = MOUSE_BUTTON_LEFT
	InputMap.action_add_event("attack", click)
