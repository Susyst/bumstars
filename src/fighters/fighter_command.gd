class_name FighterCommand
extends RefCounted
## What a fighter is being told to do this tick. Players, bots and (later) the network all fill this in.

var move := Vector3.ZERO       # flat direction, length 0 to 1
var aim_point := Vector3.ZERO  # world position being aimed at
var attack := false            # held
var jump := false              # these three are used once, then cleared
var dodge := false
var use_super := false

func clear_presses() -> void:
	jump = false
	dodge = false
	use_super = false
