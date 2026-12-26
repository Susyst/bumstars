class_name Health
extends Node
## Hit points. Knows nothing about what it belongs to.

signal changed(current: float, maximum: float)
signal emptied

var maximum := 100.0
var current := 100.0

func setup(amount: float) -> void:
	maximum = amount
	current = amount

func damage(amount: float) -> void:
	if current <= 0.0:
		return
	current = maxf(current - amount, 0.0)
	changed.emit(current, maximum)
	if current <= 0.0:
		emptied.emit()

func heal(amount: float) -> void:
	current = minf(current + amount, maximum)
	changed.emit(current, maximum)

func raise_maximum(amount: float) -> void:
	maximum += amount
	heal(amount)

func fraction() -> float:
	return current / maximum
