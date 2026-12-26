class_name ResolutionScaler
extends Node
## Draws the 3D picture smaller on computers that can't keep up, so that the game stays smooth. Text stays sharp.

const MOST_LINES := 1080.0   # a 4K screen gets a Full HD picture
const SCALES := [1.0, 0.85, 0.7, 0.55]
const SLOW_FRAME := 1.0 / 45.0
const MEASURE_SECONDS := 2.0
var _step := 0
var _frames := 0
var _time := 0.0

func _ready() -> void:
	get_viewport().size_changed.connect(_apply)
	_apply()

## Loading makes slow frames too. Call this when it's done, so that they don't count.
func restart_measuring() -> void:
	_frames = 0
	_time = 0.0

func _process(delta: float) -> void:
	_frames += 1
	_time += delta
	if _time < MEASURE_SECONDS:
		return
	if _time / _frames > SLOW_FRAME and _step < SCALES.size() - 1:
		_step += 1
		_apply()
	restart_measuring()

func _apply() -> void:
	var lines := float(get_viewport().get_visible_rect().size.y)
	if get_window():
		lines = get_window().size.y
	get_viewport().scaling_3d_scale = minf(1.0, MOST_LINES / maxf(lines, 1.0)) * SCALES[_step]
