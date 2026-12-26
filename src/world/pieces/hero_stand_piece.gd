class_name HeroStandPiece
extends MapPiece
## A pedestal where the player can switch hero. "hero" is a name from Roster.HERO_IDS.

func build() -> void:
	var stand := HeroStand.new()
	stand.hero = Roster.fighter(text("hero") if text("hero") in Roster.HERO_IDS else Roster.HERO_IDS[0])
	place(stand)
