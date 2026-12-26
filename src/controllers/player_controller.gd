class_name PlayerController
extends FighterController
## Turns keyboard, mouse and gamepad input into commands, relative to the camera.

var camera: FollowCamera

func think(command: FighterCommand, _delta: float) -> void:
	var stick := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	command.move = Vector3(stick.x, 0, stick.y).rotated(Vector3.UP, camera.yaw)
	command.aim_point = camera.aim_point()
	command.attack = Input.is_action_pressed("attack")

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("jump"):
		fighter.command.jump = true
	elif event.is_action_pressed("dodge"):
		fighter.command.dodge = true
	elif event.is_action_pressed("super"):
		fighter.command.use_super = true
