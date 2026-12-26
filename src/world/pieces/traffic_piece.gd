class_name TrafficPiece
extends MapPiece
## A lane of flying cars. "length" is how far they go, "count" how many there are.

func build() -> void:
	var traffic := Traffic.new()
	traffic.length = number("length", 160.0)
	traffic.count = int(number("count", 5))
	place(traffic)
