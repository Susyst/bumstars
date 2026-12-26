class_name SignPiece
extends MapPiece
## Floating text.

func build() -> void:
	map.add_child(Signs.create(text("text"), color(), position(), int(number("size", 120))))
