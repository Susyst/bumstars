class_name Interactable
extends Node3D
## Something the player can use by standing near it and pressing the interact key.

signal used

var prompt := ""
var reach := 2.6

func is_near(fighter: Fighter) -> bool:
	return fighter.global_position.distance_to(global_position) < reach
