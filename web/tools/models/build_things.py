"""Builds the models without bones: build/models/weapons/*.glb and build/models/props/*.glb. Usage: python3 build_things.py [name ...]"""
import sys
from pathlib import Path

from props import PROPS
from weapons import WEAPONS

ASSETS = Path(__file__).parents[2] / "build/models"

if __name__ == "__main__":
    for folder, recipes in (("weapons", WEAPONS), ("props", PROPS)):
        (ASSETS / folder).mkdir(parents=True, exist_ok=True)
        for name, recipe in recipes.items():
            if not sys.argv[1:] or name in sys.argv[1:]:
                print(recipe().save(ASSETS / folder / f"{name}.glb"))
