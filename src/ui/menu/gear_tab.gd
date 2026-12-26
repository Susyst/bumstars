class_name GearTab
extends HBoxContainer
## What you wear, your backpack, and what can be done with the chosen item: wear, upgrade or salvage.

var hero: HeroProfile
var _chosen: GearItem
var _worn := MenuKit.column(8)
var _pack := GridContainer.new()
var _details := MenuKit.column(8)
var _preview := HeroPreview.new()

func _ready() -> void:
	add_theme_constant_override("separation", 18)
	_chosen = hero.worn.weapon
	add_child(_worn)
	var middle := MenuKit.column(8)
	middle.size_flags_horizontal = SIZE_EXPAND_FILL
	middle.add_child(MenuKit.label("BACKPACK", 18, Palette.HIGHLIGHT))
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_pack.columns = 2
	scroll.add_child(_pack)
	middle.add_child(scroll)
	add_child(middle)
	var right := MenuKit.column(8)
	right.custom_minimum_size.x = 300
	_preview.custom_minimum_size = Vector2(300, 270)
	right.add_child(_preview)
	right.add_child(_details)
	add_child(right)
	hero.changed.connect(_refresh)
	_refresh.call_deferred()

func _refresh() -> void:
	if not _chosen in hero.backpack and not _chosen in hero.worn.values():
		_chosen = hero.worn.weapon
	MenuKit.clear(_worn)
	_worn.add_child(MenuKit.label("WEARING", 18, Palette.HIGHLIGHT))
	var slots: Dictionary = Tables.read("gear").slots
	for slot: String in slots:
		if hero.worn.has(slot):
			_worn.add_child(ItemButton.create(hero.worn[slot], _choose.bind(hero.worn[slot]), hero.worn[slot] == _chosen, true))
		else:
			_worn.add_child(MenuKit.label("%s: nothing yet" % slots[slot], 16, Color(Palette.TEXT, 0.6)))
	_worn.add_child(_totals())
	MenuKit.clear(_pack)
	for item in hero.backpack:
		_pack.add_child(ItemButton.create(item, _choose.bind(item), item == _chosen))
	if hero.backpack.is_empty():
		_pack.add_child(MenuKit.label("Empty. Smash robots and win\nmatches to find gear.", 16, Color(Palette.TEXT, 0.6)))
	_show_details()
	_preview.display(hero.fighter_data())

func _choose(item: GearItem) -> void:
	_chosen = item
	_refresh()

func _totals() -> Label:
	var lines: Array[String] = ["TOTAL BONUS"]
	var totals := hero.stats().values()
	for stat: String in totals:
		lines.append(FighterStats.describe(stat, totals[stat]))
	return MenuKit.label("\n".join(lines), 14, Palette.PLAYER)

func _show_details() -> void:
	MenuKit.clear(_details)
	_details.add_child(MenuKit.label(_chosen.title(), 20, _chosen.color()))
	_details.add_child(MenuKit.label("\n".join(_comparison()), 15))
	var buttons := MenuKit.row(6)
	var is_worn: bool = _chosen in hero.worn.values()
	if not is_worn:
		buttons.add_child(MenuKit.button("Wear", hero.wear.bind(_chosen), Palette.HIGHLIGHT, 16))
	var upgrade := MenuKit.button("Upgrade (%d)" % _chosen.upgrade_cost() if _chosen.can_upgrade() else "Maxed", hero.upgrade.bind(_chosen), Color("2f8f6b"), 16)
	upgrade.disabled = not _chosen.can_upgrade() or hero.scrap < _chosen.upgrade_cost()
	buttons.add_child(upgrade)
	if not is_worn:
		buttons.add_child(MenuKit.button("Salvage +%d" % _chosen.scrap_value(), hero.salvage.bind(_chosen), MenuKit.BUTTON, 16))
	_details.add_child(buttons)

## The item's bonuses, and for items in the backpack what wearing it would change.
func _comparison() -> Array[String]:
	var lines: Array[String] = []
	var worn: GearItem = hero.worn.get(_chosen.slot())
	var now := worn.stats() if worn and worn != _chosen else {}
	var bonuses := _chosen.stats()
	for stat: String in bonuses:
		var change: float = bonuses[stat] - now.get(stat, 0.0)
		lines.append(FighterStats.describe(stat, bonuses[stat]) + ("" if now.is_empty() else "   (%s)" % ("better" if change > 0.001 else "worse" if change < -0.001 else "same")))
	for stat: String in now:
		if not bonuses.has(stat):
			lines.append("Loses " + FighterStats.describe(stat, now[stat]))
	return lines
