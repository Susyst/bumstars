class_name SkillTab
extends Control
## The skill tree: three branches side by side, read from data/skills.json. Click a skill to put a point in it.

const TILE := Vector2(148, 62)
const ROW_HEIGHT := 96.0
const COLUMN_WIDTH := 84.0
const TOP := 48.0
var hero: HeroProfile
var _tiles := {}
var _about := MenuKit.label("", 17)

func _ready() -> void:
	size_flags_horizontal = SIZE_EXPAND_FILL
	size_flags_vertical = SIZE_EXPAND_FILL
	hero.changed.connect(_refresh)
	resized.connect(_refresh)
	_refresh.call_deferred()

func _refresh() -> void:
	MenuKit.clear(self)
	_about = MenuKit.label("Every level gives one skill point. Hover over a skill to see what it does.", 17)
	_about.position = Vector2(8, size.y - 40)
	_tiles = {}
	for branch: Dictionary in _branches():
		var heading := MenuKit.label(branch.name.to_upper(), 26, Color(branch.color))
		heading.position = Vector2(_middle(branch.id) - heading.get_minimum_size().x * 0.5, 4)
		add_child(heading)
	for id: String in SkillTree.all():
		_add_tile(id)
	add_child(_about)
	var again := MenuKit.button("Reset skills (%d scrap)" % HeroProfile.RESET_COST, hero.reset_skills, MenuKit.BUTTON, 16)
	again.disabled = hero.skills.spent() == 0 or hero.scrap < HeroProfile.RESET_COST
	again.position = Vector2(size.x - 230, size.y - 46)
	add_child(again)
	queue_redraw()

func _add_tile(id: String) -> void:
	var skill: Dictionary = SkillTree.all()[id]
	var rank := hero.skills.rank(id)
	var color := Color(_branch(skill.branch).color)
	var open := hero.skills.is_open(id)
	var tile := MenuKit.button("%s\n%d / %d" % [skill.name, rank, skill.ranks], hero.learn.bind(id), color.darkened(0.15) if rank > 0 else (color.darkened(0.62) if open else Color("2a2e48")), 15)
	tile.custom_minimum_size = TILE
	tile.position = _place(skill) - TILE * 0.5
	tile.disabled = rank == 0 and not open
	tile.mouse_entered.connect(_explain.bind(id))
	tile.focus_entered.connect(_explain.bind(id))
	_tiles[id] = tile
	add_child(tile)

func _explain(id: String) -> void:
	var skill: Dictionary = SkillTree.all()[id]
	var parts: Array = [skill.note] if skill.has("note") else skill.stats.keys().map(func(stat: String) -> String: return FighterStats.describe(stat, skill.stats[stat]))
	var needs := "" if hero.skills.is_open(id) else "   Needs %s first." % SkillTree.all()[skill.after].name
	_about.text = "%s: %s%s%s" % [skill.name, ", ".join(parts), " per rank" if int(skill.ranks) > 1 else "", needs]

func _draw() -> void:
	for id: String in _tiles:
		var skill: Dictionary = SkillTree.all()[id]
		if skill.has("after"):
			var color := Color(_branch(skill.branch).color) if hero.skills.rank(skill.after) > 0 else Color("4a5078")
			draw_line(_place(SkillTree.all()[skill.after]), _place(skill), color, 5.0, true)

func _branches() -> Array:
	return Tables.read("skills").branches

func _branch(id: String) -> Dictionary:
	return _branches().filter(func(branch: Dictionary) -> bool: return branch.id == id)[0]

func _middle(branch: String) -> float:
	var ids := _branches().map(func(each: Dictionary) -> String: return each.id)
	return size.x * (ids.find(branch) + 0.5) / ids.size()

func _place(skill: Dictionary) -> Vector2:
	return Vector2(_middle(skill.branch) + int(skill.column) * COLUMN_WIDTH, TOP + TILE.y * 0.5 + int(skill.row) * ROW_HEIGHT)
