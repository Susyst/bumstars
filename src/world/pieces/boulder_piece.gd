class_name BoulderPiece
extends MapPiece
## A boulder that weapons can dig into on desktop.

func build() -> void:
	var rock := Boulder.create()
	rock.noise_seed = map.noise.seed + int(position().x * 7.0 + position().z * 13.0)
	place(rock, true)
