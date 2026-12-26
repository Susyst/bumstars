class_name SkillTree
extends RefCounted
## The skills one player has learned. data/skills.json describes the tree.

var ranks := {}

static func all() -> Dictionary:
	return Tables.read("skills").skills

func rank(skill: String) -> int:
	return ranks.get(skill, 0)

func spent() -> int:
	return ranks.values().reduce(func(sum: int, value: int) -> int: return sum + value, 0)

func is_open(skill: String) -> bool:
	var before: String = all()[skill].get("after", "")
	return before == "" or rank(before) > 0

func can_grow(skill: String) -> bool:
	return is_open(skill) and rank(skill) < int(all()[skill].ranks)

func grow(skill: String) -> void:
	ranks[skill] = rank(skill) + 1

func stats() -> Dictionary:
	var total := FighterStats.new()
	for skill: String in ranks:
		total.add(all()[skill].stats, ranks[skill])
	return total.values()

static func from_dictionary(saved: Dictionary) -> SkillTree:
	var tree := SkillTree.new()
	for skill: String in saved:
		if all().has(skill):
			tree.ranks[skill] = clampi(int(saved[skill]), 0, int(all()[skill].ranks))
	return tree
