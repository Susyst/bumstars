class_name PortalPiece
extends MapPiece
## A gate to another game mode. "destination" is a name from data/places.json, "paint" its colour.

func build() -> void:
	var portal := Portal.new()
	portal.destination = text("destination")
	portal.title = text("title")
	portal.paint = text("paint", "blue")
	place(portal, true)
