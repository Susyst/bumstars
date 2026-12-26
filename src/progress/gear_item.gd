class_name GearItem
extends RefCounted
## One weapon, armor, pair of boots or charm that a player owns. data/gear.json lists the kinds.

var kind := "energy_sword"
var rarity := 0
var level := 1
var upgrades := 0
## Random bonuses: stat to amount.
var extras := {}

static func create(of_kind: String, at_level := 1, of_rarity := 0) -> GearItem:
	var item := GearItem.new()
	item.kind = of_kind
	item.level = at_level
	item.rarity = of_rarity
	var bonuses: Dictionary = _table().extras
	var names := bonuses.keys()
	names.shuffle()
	for stat: String in names.slice(0, int(item._rarity().extras)):
		item.extras[stat] = snappedf(bonuses[stat] * randf_range(0.8, 1.4), 0.001)
	return item

## luck makes the better rarities more likely, at_least rules out the lower ones.
static func roll(at_level: int, luck := 0.0, at_least := 0) -> GearItem:
	var chances := {}
	for i in range(at_least, _table().rarities.size()):
		chances[i] = float(_table().rarities[i].weight) * (1.0 + luck if i > 0 else 1.0)
	return create(_table().kinds.keys().pick_random(), at_level, Tables.weighted(chances))

func title() -> String:
	return info().name + (" +%d" % upgrades if upgrades else "")

func rarity_name() -> String:
	return _rarity().name

func color() -> Color:
	return Color(String(_rarity().color))

func slot() -> String:
	return info().slot

func info() -> Dictionary:
	return _table().kinds[kind]

func stats() -> Dictionary:
	var grown: float = (1.0 + (level - 1) * _table().growth + upgrades * _table().upgrade)
	var result := {}
	for stat: String in info().stats:
		result[stat] = info().stats[stat] * _rarity().strength * grown
	for stat: String in extras:
		result[stat] = result.get(stat, 0.0) + extras[stat] * grown
	return result

## One number to compare items by.
func power() -> int:
	return roundi(10.0 * _rarity().strength * (1.0 + (level - 1) * 0.1 + upgrades * _table().upgrade) * (1.0 + extras.size() * 0.15))

func scrap_value() -> int:
	return int(_rarity().scrap) + level + upgrades * 5

func upgrade_cost() -> int:
	return roundi((10 + rarity * 8) * (1.0 + upgrades * 0.6))

func can_upgrade() -> bool:
	return upgrades < int(_table().max_upgrade)

func to_dictionary() -> Dictionary:
	return {"kind": kind, "rarity": rarity, "level": level, "upgrades": upgrades, "extras": extras}

## Returns null when the save holds something that doesn't exist.
static func from_dictionary(saved: Dictionary) -> GearItem:
	if not _table().kinds.has(saved.get("kind", "")):
		return null
	var item := GearItem.new()
	item.kind = saved.kind
	item.rarity = clampi(int(saved.get("rarity", 0)), 0, _table().rarities.size() - 1)
	item.level = maxi(int(saved.get("level", 1)), 1)
	item.upgrades = clampi(int(saved.get("upgrades", 0)), 0, int(_table().max_upgrade))
	for stat: String in saved.get("extras", {}):
		if _table().extras.has(stat):
			item.extras[stat] = float(saved.extras[stat])
	return item

func _rarity() -> Dictionary:
	return _table().rarities[rarity]

static func _table() -> Dictionary:
	return Tables.read("gear")
