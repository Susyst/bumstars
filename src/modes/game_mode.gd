class_name GameMode
extends Node
## Base class for the rules of an area: who spawns, who can hurt whom, and how it ends.

signal travel_requested(mode: GameMode)
signal hero_chosen(hero: FighterData)
signal announced(text: String, color: Color)
signal finished(won: bool, headline: String, detail: String)

const MONSTERS := 100
const RETURN_SECONDS := 7.0
var arena: Arena
var hero: FighterData
var is_over := false

func title() -> String:
	return ""

func map_path() -> String:
	return ""

func begin() -> void:
	pass

func objective() -> String:
	return ""

## Shown big at the top of the screen. Empty hides it.
func clock() -> String:
	return ""

func can_hurt(attacker: Fighter, victim: Fighter) -> bool:
	return attacker.team != victim.team

## Where bots go when there's nothing to fight.
func rally_point(_fighter: Fighter) -> Vector3:
	return Vector3.ZERO

func end(won: bool, headline: String, detail: String) -> void:
	if is_over:
		return
	is_over = true
	arena.effects.interface_sound("win" if won else "lose")
	finished.emit(won, headline, detail)
	await get_tree().create_timer(RETURN_SECONDS).timeout
	if is_inside_tree():
		travel_requested.emit(HubMode.new())

static func format_time(seconds: float) -> String:
	var whole := maxi(0, ceili(seconds))
	return "%d:%02d" % [whole / 60, whole % 60]
