class_name HeroProfile
extends RefCounted
## A character that a player made: name, look, level, gear and skills. This is what gets saved.

signal changed
signal levelled_up(level: int)

const BACKPACK_SIZE := 30
const RESET_COST := 25
var hero_name := "Hero"
var look := Look.new()
var level := 1
var xp := 0
var scrap := 0
var skills := SkillTree.new()
var backpack: Array[GearItem] = []
## Slot name to the item worn there. New armor changes the outfit, but any outfit can be worn over it.
var worn := {}

static func create(called: String, wanted: Look, weapon_kind: String) -> HeroProfile:
	var hero := HeroProfile.new()
	hero.hero_name = called
	hero.look = wanted
	for kind: String in [weapon_kind, wanted.outfit, "sprint_boots"]:
		var item := GearItem.create(kind)
		hero.worn[item.slot()] = item
	return hero

# --- Levels ---

static func highest_level() -> int:
	return int(Tables.read("skills").max_level)

func xp_needed() -> int:
	return 40 + level * 35

func gain_xp(amount: int) -> void:
	if level >= highest_level():
		return
	xp += roundi(amount * stats().factor("xp"))
	while xp >= xp_needed() and level < highest_level():
		xp -= xp_needed()
		level += 1
		levelled_up.emit(level)
	if level >= highest_level():
		xp = 0
	changed.emit()

func skill_points() -> int:
	return level - 1 - skills.spent()

func learn(skill: String) -> bool:
	if skill_points() <= 0 or not skills.can_grow(skill):
		return false
	skills.grow(skill)
	changed.emit()
	return true

func reset_skills() -> bool:
	if scrap < RESET_COST or skills.spent() == 0:
		return false
	scrap -= RESET_COST
	skills = SkillTree.new()
	changed.emit()
	return true

# --- Gear ---

## A full backpack turns the new item into scrap.
func collect(item: GearItem) -> void:
	if backpack.size() >= BACKPACK_SIZE:
		scrap += item.scrap_value()
	else:
		backpack.push_front(item)
	changed.emit()

func collect_scrap(amount: int) -> void:
	scrap += amount
	changed.emit()

func wear(item: GearItem) -> void:
	var spot := backpack.find(item)
	if spot < 0:
		return
	backpack.remove_at(spot)
	if worn.has(item.slot()):
		backpack.insert(spot, worn[item.slot()])
	worn[item.slot()] = item
	if item.info().has("outfit"):
		look.outfit = item.info().outfit
	changed.emit()

func salvage(item: GearItem) -> void:
	if item in backpack:
		backpack.erase(item)
		scrap += item.scrap_value()
		changed.emit()

func upgrade(item: GearItem) -> bool:
	if not item.can_upgrade() or scrap < item.upgrade_cost():
		return false
	scrap -= item.upgrade_cost()
	item.upgrades += 1
	changed.emit()
	return true

# --- In a fight ---

func stats() -> FighterStats:
	return FighterStats.sum(worn.values().map(func(item: GearItem) -> Dictionary: return item.stats()) + [skills.stats()])

func fighter_data() -> FighterData:
	return FighterData.hero(hero_name, look.copy(), Roster.weapon(worn.weapon.kind), stats(), level)

# --- Saving ---

func to_dictionary() -> Dictionary:
	var worn_items := {}
	for slot: String in worn:
		worn_items[slot] = worn[slot].to_dictionary()
	return {"name": hero_name, "look": look.to_dictionary(), "level": level, "xp": xp, "scrap": scrap, "skills": skills.ranks,
		"backpack": backpack.map(func(item: GearItem) -> Dictionary: return item.to_dictionary()), "worn": worn_items}

static func from_dictionary(saved: Dictionary) -> HeroProfile:
	var hero := create(String(saved.get("name", "Hero")).left(16), Look.from_dictionary(saved.get("look", {})), "energy_sword")
	hero.level = clampi(int(saved.get("level", 1)), 1, highest_level())
	hero.xp = maxi(int(saved.get("xp", 0)), 0)
	hero.scrap = maxi(int(saved.get("scrap", 0)), 0)
	hero.skills = SkillTree.from_dictionary(saved.get("skills", {}))
	for entry: Dictionary in saved.get("backpack", []):
		var item := GearItem.from_dictionary(entry)
		if item:
			hero.backpack.append(item)
	for entry: Dictionary in saved.get("worn", {}).values():
		var item := GearItem.from_dictionary(entry)
		if item:
			hero.worn[item.slot()] = item
	return hero
