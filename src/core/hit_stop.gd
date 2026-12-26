class_name HitStop
extends Node
## Freezes the action for a split second on heavy hits, so that they feel heavy. The only owner of Engine.time_scale.

const SLOW := 0.05
var _until := 0

func freeze(seconds: float) -> void:
	_until = maxi(_until, Time.get_ticks_usec() + ceili(seconds * 1_000_000))
	Engine.time_scale = SLOW

## Measured in real time, because game time hardly moves during the freeze.
func _process(_delta: float) -> void:
	if _until > 0 and Time.get_ticks_usec() >= _until:
		_release()

func _exit_tree() -> void:
	_release()

func _release() -> void:
	_until = 0
	Engine.time_scale = 1.0
