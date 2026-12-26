class_name PointPiece
extends MapPiece
## A named spot, such as a spawn point. Modes ask the map for these by group.

func build() -> void:
	map.add_point(text("group"), position())
