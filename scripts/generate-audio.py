#!/usr/bin/env python3
"""Generate per-shot narration MP3s via edge-tts with retry/backoff, voice fallback, and polite pacing."""

import asyncio
import json
import os
import subprocess
import sys
from pathlib import Path

try:
    import edge_tts
except ImportError:
    print("Missing dependency: edge-tts. Run `pip install edge-tts`.", file=sys.stderr)
    sys.exit(1)

ROOT = Path(__file__).resolve().parent.parent
PROJECT_CFG = json.loads((ROOT / "config" / "project.json").read_text(encoding="utf-8"))
STORY_CFG = json.loads((ROOT / "config" / "story.json").read_text(encoding="utf-8"))
AUDIO_DIR = ROOT / "audio" / "shots"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

FALLBACK_VOICES = [
    "en-US-AndrewNeural",
    "en-US-GuyNeural",
    "en-US-ChristopherNeural",
    "en-US-BrianNeural",
]


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


async def synth_once(text: str, voice: str, rate: str, mp3_path: Path) -> list:
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate)
    words = []
    audio_bytes = 0
    with open(mp3_path, "wb") as f:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                data = chunk["data"]
                f.write(data)
                audio_bytes += len(data)
            elif chunk["type"] == "WordBoundary":
                start_sec = chunk["offset"] / 10_000_000.0
                dur_sec = chunk["duration"] / 10_000_000.0
                words.append({
                    "word": chunk["text"],
                    "start": round(start_sec, 4),
                    "end": round(start_sec + dur_sec, 4),
                })
    if audio_bytes == 0:
        raise RuntimeError("Edge TTS returned 0 audio bytes.")
    return words


async def synth_shot(shot: dict, primary_voice: str, rate: str) -> dict:
    shot_id = shot["id"]
    text = shot["narration"].strip()
    mp3_path = AUDIO_DIR / f"{shot_id}.mp3"

    voices_to_try = [primary_voice] + [v for v in FALLBACK_VOICES if v != primary_voice]
    words = []
    last_err = None

    for attempt in range(1, 7):
        voice = voices_to_try[0] if attempt <= 4 else voices_to_try[(attempt - 4) % len(voices_to_try)]
        try:
            print(f"[TTS] Synthesizing {shot_id} ({voice}, attempt {attempt}/6)...", flush=True)
            words = await synth_once(text, voice, rate, mp3_path)
            last_err = None
            break
        except Exception as err:
            last_err = err
            wait_sec = min(15, 2 * attempt)
            print(f"[TTS] Transient error on {shot_id}: {err}. Retrying in {wait_sec}s...", flush=True)
            await asyncio.sleep(wait_sec)

    if last_err is not None:
        raise last_err

    actual_dur = probe_duration(mp3_path)
    padded_dur = round(actual_dur + 0.3, 3)

    if not words:
        tokens = text.split()
        step = actual_dur / max(1, len(tokens))
        words = [
            {"word": tok, "start": round(i * step, 4), "end": round((i + 1) * step, 4)}
            for i, tok in enumerate(tokens)
        ]

    return {
        "id": shot_id,
        "audioFile": f"audio/shots/{shot_id}.mp3",
        "speechDurationSec": round(actual_dur, 3),
        "durationSec": padded_dur,
        "words": words,
    }


async def main() -> None:
    voice = os.environ.get("TTS_VOICE") or PROJECT_CFG.get("voice", "en-US-AndrewNeural")
    rate = PROJECT_CFG.get("voiceRate", "+4%")
    fps = int(PROJECT_CFG.get("fps", 30))

    shot_timings = []
    cursor_frame = 0

    for shot in STORY_CFG["shots"]:
        meta = await synth_shot(shot, voice, rate)
        frame_count = max(15, round(meta["durationSec"] * fps))
        meta["startFrame"] = cursor_frame
        meta["endFrame"] = cursor_frame + frame_count - 1
        meta["frameCount"] = frame_count
        meta["startSec"] = round(cursor_frame / fps, 4)
        cursor_frame += frame_count
        shot_timings.append(meta)
        await asyncio.sleep(0.8)

    timings_payload = {
        "fps": fps,
        "voice": voice,
        "totalFrames": cursor_frame,
        "totalDurationSec": round(cursor_frame / fps, 3),
        "shots": shot_timings,
    }

    out_json = ROOT / "config" / "timings.json"
    out_json.write_text(json.dumps(timings_payload, indent=2), encoding="utf-8")
    print(f"[TTS] Wrote {out_json} ({cursor_frame} frames, {timings_payload['totalDurationSec']}s).")


if __name__ == "__main__":
    asyncio.run(main())
