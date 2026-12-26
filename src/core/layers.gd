class_name Layers
extends RefCounted
## Names for the physics layers.

const WORLD := 1
const FIGHTERS := 2
const LOOSE := 4
## Scenery that has take_hit(). Kept apart so hit checks never have to search the whole terrain.
const BREAKABLE := 8
