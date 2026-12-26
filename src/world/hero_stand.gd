class_name HeroStand
extends Interactable
## A lit pad with a hero on it. Use it to switch to that hero.

const BASE_HEIGHT := 0.42
var hero: FighterData

func _ready() -> void:
	prompt = "Play as %s" % hero.display_name
	var base: Node3D = load("res://assets/props/hero_pad.glb").instantiate()
	Surfaces.dress(base)
	add_child(base)
	var body := FighterVisual.create(hero)
	body.position.y = BASE_HEIGHT
	add_child(body)
	add_child(_label(hero.display_name, Palette.TEXT, 3.05, 74))
	add_child(_label(hero.role, Palette.HIGHLIGHT, 2.68, 44))

func _label(words: String, color: Color, height: float, size: int) -> Label3D:
	var label := Signs.create(words, color, Vector3(0, height, 0), size)
	label.outline_size = 18
	label.outline_modulate = Palette.INK
	return label
