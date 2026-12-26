class_name StationPiece
extends MapPiece
## Something to use with E. "model" is a prop, "tab" the page it opens, "prompt" what the screen says nearby.

func build() -> void:
	place(Station.create(text("model"), text("tab"), text("prompt")), true)
