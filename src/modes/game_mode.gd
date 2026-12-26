class_name GameMode
extends Node
## Base class for the rules of an area: who spawns, who can hurt whom, what you earn, and how it ends.

signal travel_requested(mode: GameMode)
signal announced(text: String, color: Color)
signal earned(xp: int)
signal finished(won: bool, headline: String, detail: String)

const MONSTERS := 100
const RETURN_SECONDS := 7.0
var arena: Arena
var hero: HeroProfile
## The entry in data/places.json, for modes that are played on several maps.
var place := {}
var is_over := false
var earned_xp := 0
var earned_scrap := 0
var found: Array[GearItem] = []

func title() -> String:
	return place.get("title", "")

func map_path() -> String:
	return "res://maps/%s.json" % place.get("map", "")

func begin() -> void:
	pass

func objective() -> String:
	return ""

## Shown big at the top of the screen. Empty hides it.
func clock() -> String:
	return ""

## What E would do right now. Empty when there is nothing to use.
func prompt() -> String:
	return ""

func can_hurt(attacker: Fighter, victim: Fighter) -> bool:
	return attacker.team != victim.team

## Where bots go when there's nothing to fight.
func rally_point(_fighter: Fighter) -> Vector3:
	return Vector3.ZERO

# --- Rewards ---

func earn(xp: int, scrap: int) -> void:
	earned_xp += xp
	earned_scrap += scrap
	hero.collect_scrap(scrap)
	hero.gain_xp(xp)
	earned.emit(xp)

func find_item(item: GearItem) -> void:
	found.append(item)
	hero.collect(item)
	announced.emit("%s %s" % [item.rarity_name(), item.title()], item.color())

func roll_item(at_least := 0) -> GearItem:
	return GearItem.roll(hero.level, hero.stats().of("luck"), at_least)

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
