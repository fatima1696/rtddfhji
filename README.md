# Wastewater Cycle 3D Explainer (9:16 Vertical)

A GitHub-ready **Three.js + Vite + Playwright + `edge-tts` + FFmpeg + 6-job GitHub Actions** repository reverse-engineered from *"Where Your Poop Actually Goes"* (`hkeyjWpRDQM`), rewritten with an original copyright-safe script (*Where Your Flush Actually Goes*).

## Highlights
- **14 Iterative "But / So" Shots (`config/story.json`)**: Street flooding → Outhouse pit → Brick sewer → River contamination → Gravity slope pipe → Electric pumping station → Bar screen → Settling tanks → Aeration tank (green oxygen microbes) → Clean river outflow → Anaerobic digester (purple microbes + methane) → Biogas generator → Belt-press biosolids cake → Wheat sprouts & dinner bread loop.
- **GitHub Actions Fixes Built In**:
  - Uses `npm install` without `cache: "npm"` so no `package-lock.json` is required.
  - `scripts/generate-audio.py` includes 6 retries with exponential backoff, polite `0.8s` pacing delay, and automatic Edge-TTS voice fallback to avoid `ConnectionClosedBeforeAudio`.
- **Anti-Flicker WebGL Rendering**: `camera.near = 0.25`, `PCFSoftShadowMap`, shadows disabled on thin bars/stems, `gl.finish()` + double `requestAnimationFrame`, detached Vite cleanup with `process.exit(0)`.

## Run on GitHub Actions
1. Unzip and push this repo to GitHub.
2. Go to **Actions → Render 9x16 Cel-Shaded Wastewater Explainer → Run workflow**.
3. Download the `sewer-cycle-final-1080p` artifact when complete.
