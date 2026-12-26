class_name FighterStats
extends RefCounted
## The bonuses of one fighter, added up from gear, skills, cubes and twists. data/stats.json lists the names.

const MOST_ARMOR := 0.6
var _values := {}

static func sum(parts: Array) -> FighterStats:
	var stats := FighterStats.new()
	for part: Dictionary in parts:
		stats.add(part)
	return stats

func add(bonuses: Dictionary, times := 1.0) -> void:
	for stat: String in bonuses:
		assert(Tables.read("stats").has(stat), "No such stat: " + stat)
		_values[stat] = of(stat) + float(bonuses[stat]) * times

func of(stat: String) -> float:
	return _values.get(stat, 0.0)

## 1 plus the bonus, for multiplying with.
func factor(stat: String) -> float:
	return maxf(1.0 + of(stat), 0.1)

func damage_taken() -> float:
	return 1.0 - minf(of("armor"), MOST_ARMOR)

func copy() -> FighterStats:
	return FighterStats.sum([_values])

func values() -> Dictionary:
	return _values.duplicate()

static func describe(stat: String, amount: float) -> String:
	var info: Dictionary = Tables.read("stats")[stat]
	if info.get("whole", false):
		return "+%d %s" % [roundi(amount), info.label]
	return "%+.*f%% %s" % [1 if absf(amount) < 0.1 else 0, amount * 100.0, info.label]
