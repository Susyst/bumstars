class_name FighterData
extends Resource
## Everything that makes one hero or monster different from another. Edit the files in data/fighters.

@export var display_name := ""
@export var role := ""
@export_multiline var blurb := ""
@export var model: PackedScene
@export var weapon: WeaponData
@export var super_script: Script
@export var super_charge_per_second := 2.5
@export var max_health := 100.0
@export var speed := 6.5
@export var model_scale := 1.0
