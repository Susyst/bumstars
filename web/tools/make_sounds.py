"""Rebuilds the sound effects and music in client/assets/sfx. Run: python3 tools/make_sounds.py"""
import wave
from pathlib import Path

import numpy as np

FOLDER = Path(__file__).parents[1] / "client/assets/sfx"
RATE = 32000
random = np.random.default_rng(7)


def clock(seconds):
    return np.arange(int(RATE * seconds)) / RATE


def hiss(seconds, softness=0.0):
    """Noise. A softness near 0.05 is a rumble, 0 leaves it sharp."""
    noise = random.uniform(-1, 1, int(RATE * seconds))
    if not softness:
        return noise
    window = np.exp(-np.arange(400) * softness)
    return np.convolve(noise, window / window.sum())[: len(noise)]


def sweep(seconds, start, end, square=0.0):
    """A tone that slides between two pitches. square makes it buzz."""
    t = clock(seconds)
    phase = 2 * np.pi * np.cumsum(end + (start - end) * np.exp(-t / seconds * 4)) / RATE
    return np.sin(phase) * (1 - square) + np.sign(np.sin(phase)) * square * 0.5


def fade(seconds, speed):
    return np.exp(-clock(seconds) * speed)


def tune(pitches, step, speed=8):
    result = np.zeros(int(RATE * (step * len(pitches) + 0.5)))
    for i, pitch in enumerate(pitches):
        t = clock(0.5)
        start = int(RATE * i * step)
        result[start:start + len(t)] += (np.sin(2 * np.pi * pitch * t) + 0.35 * np.sign(np.sin(2 * np.pi * pitch * t))) * np.exp(-t * speed)
    return result


def save(name, sound, volume=0.8):
    sound = sound / np.abs(sound).max() * volume
    if name != "music":
        sound[-200:] *= np.linspace(1, 0, 200)
    with wave.open(str(FOLDER / f"{name}.wav"), "wb") as file:
        file.setparams((1, 2, RATE, 0, "NONE", ""))
        file.writeframes((sound * 32767).astype("<i2").tobytes())


def music():
    """Eight bars of synth: drums, a bouncing bass and a bright melody. It loops."""
    beat, beats = 60 / 124, 32
    length = int(RATE * beat * beats)
    track = np.zeros(length)

    def play(at, sound, volume):
        np.add.at(track, (int(at * beat * RATE) + np.arange(len(sound))) % length, sound * volume)

    note = lambda n: 220 * 2 ** (n / 12)
    kick = sweep(0.25, 170, 48) * fade(0.25, 14)
    snare = hiss(0.18, 0.6) * fade(0.18, 22) + sweep(0.18, 260, 170) * fade(0.18, 30) * 0.5
    hat = np.diff(hiss(0.05), prepend=0) * fade(0.05, 90)
    for b in range(beats):
        play(b, kick, 0.9)
        play(b + 0.5, hat, 0.16)
        if b % 2:
            play(b, snare, 0.8)
    for bar, root in enumerate((-12, -16, -9, -14) * 2):   # A minor, F, C, G
        for i in range(8):
            t = clock(beat * 0.45)
            pitch = note(root + (12 if i % 2 else 0)) / 2
            play(bar * 4 + i * 0.5, np.tanh(3 * np.sin(2 * np.pi * pitch * t)) * np.exp(-t * 7), 0.3)
        chord = (0, 3, 7) if root in (-12,) else (0, 4, 7)
        for i, step in enumerate((0, 2, 1, 2, 0, 2, 1, 0)):
            if bar >= 4 or i % 2 == 0:
                t = clock(beat * 0.9)
                pitch = note(root + 12 + chord[step])
                play(bar * 4 + i * 0.5, (np.sin(2 * np.pi * pitch * t) + 0.3 * np.sin(4 * np.pi * pitch * t)) * np.exp(-t * 6), 0.16)
    return track


SOUNDS = {
    "swing": (lambda: hiss(0.22, 0.12) * np.sin(np.pi * clock(0.22) / 0.22) ** 2 + sweep(0.22, 500, 180) * fade(0.22, 16) * 0.12, 0.45),
    "hit": (lambda: hiss(0.2, 0.3) * fade(0.2, 30) + sweep(0.2, 320, 70) * fade(0.2, 20), 0.8),
    "boom": (lambda: hiss(1.2, 0.05) * fade(1.2, 4) * 3 + sweep(1.2, 150, 30) * fade(1.2, 4), 0.95),
    "dig": (lambda: hiss(0.2, 0.3) * fade(0.2, 24) * (1 + np.sin(clock(0.2) * 700)), 0.6),
    "chop": (lambda: hiss(0.16, 0.5) * fade(0.16, 45) + sweep(0.16, 900, 300) * fade(0.16, 40) * 0.6, 0.7),
    "shoot": (lambda: sweep(0.16, 1900, 260, 0.5) * fade(0.16, 20) + hiss(0.16) * fade(0.16, 70) * 0.3, 0.42),
    "cast": (lambda: sweep(0.32, 700, 90, 0.35) * fade(0.32, 10) + hiss(0.32, 0.2) * fade(0.32, 18), 0.6),
    "pickup": (lambda: tune([660, 990], 0.06, 12), 0.45),
    "craft": (lambda: tune([392, 523, 659, 784], 0.07, 9), 0.5),
    "cube": (lambda: tune([523, 784, 1046], 0.05, 10), 0.5),
    "super": (lambda: tune([262, 392, 523, 784, 1046], 0.04, 5), 0.7),
    "win": (lambda: tune([392, 523, 659, 784, 659, 784, 1046], 0.13, 5), 0.6),
    "lose": (lambda: tune([392, 370, 349, 262], 0.18, 5), 0.55),
    "horn": (lambda: sum(np.sign(np.sin(2 * np.pi * f * clock(1.0))) for f in (220, 277, 330)) * fade(1.0, 3) * np.minimum(clock(1.0) * 40, 1), 0.45),
    "music": (music, 0.6),
}

if __name__ == "__main__":
    for name, (make, volume) in SOUNDS.items():
        save(name, make(), volume)
