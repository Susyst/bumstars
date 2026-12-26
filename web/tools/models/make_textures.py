"""Draws client/assets/textures/grain.png, the fine detail on every material. Run: python3 tools/models/make_textures.py

Red is woven cloth, green scratches and dents, blue leather and skin pores, alpha soft clouds of dirt. It tiles.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

SIZE = 512
random = np.random.default_rng(3)


def spread(image, middle=0.5, contrast=0.16):
    return np.clip((image - image.mean()) / (image.std() + 1e-9) * contrast + middle, 0, 1)


def clouds(steepness):
    frequency = np.hypot(np.fft.fftfreq(SIZE)[:, None], np.fft.fftfreq(SIZE)[None])
    frequency[0, 0] = 1
    return np.fft.ifft2(np.fft.fft2(random.standard_normal((SIZE, SIZE))) / frequency ** steepness).real


def weave():
    y, x = np.mgrid[:SIZE, :SIZE] * (2 * np.pi * 32 / SIZE)
    over = np.sin(x / 2) * np.sin(y / 2) > 0
    threads = np.where(over, np.abs(np.sin(x)) * 0.8 + 0.2, np.abs(np.sin(y)) * 0.8)
    return spread(threads + spread(clouds(1.0)) * 0.8)


def scratches():
    sheet = Image.new("L", (SIZE * 3, SIZE * 3), 128)
    pen = ImageDraw.Draw(sheet)
    for _ in range(260):
        x, y, angle, length = *random.uniform(0, SIZE, 2), random.normal(0.5, 0.7), random.exponential(45) + 8
        shade = int(128 + random.choice([-1, 1]) * random.uniform(25, 95))
        for ox in range(3):
            for oy in range(3):
                a = (x + ox * SIZE, y + oy * SIZE)
                pen.line([a, (a[0] + np.cos(angle) * length, a[1] + np.sin(angle) * length)], fill=shade, width=int(random.choice([1, 1, 2])))
    lines = np.asarray(sheet, float)[SIZE:2 * SIZE, SIZE:2 * SIZE] / 255
    return np.clip(gaussian_filter(lines, 0.5, mode="wrap") + (spread(clouds(1.6)) - 0.5) * 0.35, 0, 1)


def pores():
    """Little cells, like leather: far from the nearest point is a crease."""
    points = random.uniform(0, SIZE, (1500, 2))
    from scipy.spatial import cKDTree
    grid = np.stack(np.mgrid[:SIZE, :SIZE], -1).reshape(-1, 2)
    near = cKDTree(points, boxsize=SIZE).query(grid, k=2)[0]
    return spread(gaussian_filter(np.minimum(near[:, 1] - near[:, 0], 6).reshape(SIZE, SIZE), 0.7, mode="wrap"))


if __name__ == "__main__":
    grain = np.stack([weave(), scratches(), pores(), spread(clouds(1.7), 0.5, 0.2)], -1)
    target = Path(__file__).parents[2] / "client/assets/textures/grain.png"
    Image.fromarray((grain * 255).astype(np.uint8)).save(target)
