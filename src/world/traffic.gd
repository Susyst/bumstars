class_name Traffic
extends Node3D
## Hover cars that fly past in a straight line, over and over. Only for show.

const MODELS := ["hover_car_red", "hover_car_yellow", "hover_car_blue"]
const SPEED := 13.0
var length := 160.0
var count := 5
var _cars: Array[Node3D] = []

func _ready() -> void:
	for i in count:
		var car: Node3D = load("res://assets/props/%s.glb" % MODELS[i % MODELS.size()]).instantiate()
		Surfaces.dress(car)
		car.scale = Vector3.ONE * 1.5
		car.position.z = length * (float(i) / count - 0.5)
		add_child(car)
		_cars.append(car)

func _process(delta: float) -> void:
	for car in _cars:
		car.position.z = wrapf(car.position.z + SPEED * delta, -length * 0.5, length * 0.5)
		car.position.y = sin(Time.get_ticks_msec() * 0.0012 + car.position.z * 0.05) * 0.5
