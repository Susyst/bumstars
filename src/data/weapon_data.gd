class_name WeaponData
extends Resource
## Describes a weapon. behaviour picks the Weapon subclass that knows how to use these numbers.

@export var display_name := ""
@export var behaviour: Script
@export var prop: PackedScene
## Which hand holds it: r or l.
@export var hand := "r"
@export var off_hand_prop: PackedScene
## The animations for standing ready and for running with it.
@export var stance := "idle_subtle"
@export var run := ""
## A WeaponPose that places the arms itself, for weapons without animations of their own.
@export var pose: Script
## Played one after the other. Not a PackedStringArray, because browser builds load those empty.
@export var animations: Array[String] = []
@export var damage := 20.0
@export var knockback := 4.0
@export var seconds_per_attack := 0.6
## Time between pressing attack and the hit landing.
@export var windup := 0.2
## How far away a bot or monster will try to use it.
@export var preferred_range := 2.5
@export_group("Wielder")
## Heroes get their toughness, pace and super from the weapon they carry, because there are no classes. Robots have their own.
@export var super_script: Script
@export var super_name := ""
@export var wielder_health := 180.0
@export var wielder_speed := 6.8
@export_group("Melee")
@export var reach := 3.0
@export var arc_degrees := 110.0
@export_group("Ranged")
@export var projectile: PackedScene
@export var projectile_speed := 40.0
@export var gravity := 0.0
@export var splash_radius := 0.0
@export var trail_effect := ""
