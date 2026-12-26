class_name CratePiece
extends MapPiece
## A breakable crate with a power cube inside.

func build() -> void:
	place(Crate.new())
