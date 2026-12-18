#!/usr/bin/env python3
"""Generate procedural Foley SFX cues and upbeat lo-fi underscore bed for the explainer."""

import json
import math
import wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SFX_DIR = ROOT / "audio" / "sfx"
SFX_DIR.mkdir(parents=True, exist_ok=True)
SR = 44100


def write_wav(path: Path, samples: np.ndarray) -> None:
    clipped = np.clip(samples, -0.95, 0.95)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def make_whoosh() -> np.ndarray:
    t = np.linspace(0, 0.42, int(SR * 0.42), endpoint=False)
    rng = np.random.default_rng(7)
    noise = rng.normal(0, 1, len(t))
    smooth = np.convolve(noise, np.ones(40) / 40.0, mode="same")
    return smooth * (np.sin(np.pi * t / 0.42) ** 2) * 0.28


def make_splash(dur: float = 0.7) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(19)
    noise = rng.normal(0, 1, len(t))
    smooth = np.convolve(noise, np.ones(22) / 22.0, mode="same")
    env = np.exp(-t * 5.0)
    return smooth * env * 0.36


def make_bubble_pop() -> np.ndarray:
    dur = 0.9
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    sig = np.zeros_like(t)
    for idx, onset in enumerate((0.08, 0.28, 0.52, 0.71)):
        dt = t - onset
        m = (dt >= 0) & (dt < 0.09)
        f = 320 + idx * 110 + dt[m] * 3200
        sig[m] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-dt[m] * 28) * 0.25
    return sig


def make_metal_clank() -> np.ndarray:
    dur = 0.55
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    return (
        np.sin(2 * np.pi * 620 * t) * 0.22
        + np.sin(2 * np.pi * 1180 * t) * 0.16
        + np.sin(2 * np.pi * 1890 * t) * 0.10
    ) * np.exp(-t * 14)


def make_pump_hum() -> np.ndarray:
    dur = 1.4
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.sin(np.pi * t / dur)
    return (0.14 * np.sin(2 * np.pi * 92 * t) + 0.07 * np.sin(2 * np.pi * 184 * t)) * env


def make_warning_thud() -> np.ndarray:
    dur = 0.65
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 155 * np.exp(-t * 10) + 48
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 9) * 0.45


def make_positive_chime() -> np.ndarray:
    dur = 1.5
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    sig = np.zeros_like(t)
    for i, f in enumerate([523.25, 659.25, 783.99, 1046.5]):
        onset = i * 0.08
        dt = np.maximum(0, t - onset)
        active = t >= onset
        sig[active] += np.sin(2 * np.pi * f * dt[active]) * np.exp(-dt[active] * 2.1) * 0.16
    return sig


def make_ambient_bed(total_sec: float) -> np.ndarray:
    n = int(SR * (total_sec + 1.0))
    chords = [
        [261.63, 329.63, 392.0],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [196.0, 246.94, 293.66],
    ]
    bar = 3.2
    sig = np.zeros(n, dtype=np.float64)
    for idx in range(math.ceil((total_sec + 1.0) / bar)):
        s0 = int(idx * bar * SR)
        s1 = min(n, int((idx + 1) * bar * SR))
        if s1 <= s0:
            break
        lt = np.linspace(0, (s1 - s0) / SR, s1 - s0, endpoint=False)
        env = np.sin(np.pi * lt / max(0.01, (s1 - s0) / SR)) ** 0.55
        c = chords[idx % len(chords)]
        sig[s0:s1] += (sum(np.sin(2 * np.pi * f * lt) for f in c) / len(c)) * env * 0.055
    return sig


def main() -> None:
    write_wav(SFX_DIR / "soft_whoosh.wav", make_whoosh())
    write_wav(SFX_DIR / "water_splash.wav", make_splash(0.65))
    write_wav(SFX_DIR / "water_rush.wav", make_splash(1.3) * 0.75)
    write_wav(SFX_DIR / "bubble_pop.wav", make_bubble_pop())
    write_wav(SFX_DIR / "metal_clank.wav", make_metal_clank())
    write_wav(SFX_DIR / "pump_hum.wav", make_pump_hum())
    write_wav(SFX_DIR / "warning_thud.wav", make_warning_thud())
    write_wav(SFX_DIR / "positive_chime.wav", make_positive_chime())

    timings_path = ROOT / "config" / "timings.json"
    total_sec = 105.0
    if timings_path.exists():
        total_sec = float(json.loads(timings_path.read_text(encoding="utf-8"))["totalDurationSec"])
    write_wav(ROOT / "audio" / "bgm_bed.wav", make_ambient_bed(total_sec))
    print(f"[SFX] Generated Foley cues and {total_sec:.1f}s ambient underscore.")


if __name__ == "__main__":
    main()
