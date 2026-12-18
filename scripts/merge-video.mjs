#!/usr/bin/env node
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function run(cmd, args) {
  const res = spawnSync(cmd, args, { stdio: 'inherit' });
  if (res.status !== 0) throw new Error(`${cmd} failed with exit code ${res.status}`);
}

function main() {
  const chunksDir = path.join(ROOT, 'chunks');
  const outDir = path.join(ROOT, 'out');
  fs.mkdirSync(outDir, { recursive: true });

  const chunkFiles = fs
    .readdirSync(chunksDir)
    .filter((f) => /^chunk_\d+\.mp4$/.test(f))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
    .map((f) => path.join(chunksDir, f));

  if (chunkFiles.length === 0) throw new Error('No chunk_*.mp4 files found in chunks/');

  const concatList = path.join(outDir, 'concat.txt');
  fs.writeFileSync(concatList, chunkFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));

  const silentVideo = path.join(outDir, 'video_silent.mp4');
  run('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', concatList, '-c', 'copy', silentVideo]);

  const timingsPath = path.join(ROOT, 'config', 'timings.json');
  const story = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'story.json'), 'utf8'));
  const finalVideo = path.join(outDir, 'final_video.mp4');

  if (!fs.existsSync(timingsPath)) {
    fs.copyFileSync(silentVideo, finalVideo);
    console.log(`[Merge] Copied silent video to ${finalVideo}`);
    process.exit(0);
  }

  const timings = JSON.parse(fs.readFileSync(timingsPath, 'utf8'));
  const inputs = ['-i', silentVideo];
  const filterParts = [];
  const mixLabels = [];
  let idx = 1;

  const bgmPath = path.join(ROOT, 'audio', 'bgm_bed.wav');
  if (fs.existsSync(bgmPath)) {
    inputs.push('-i', bgmPath);
    filterParts.push(`[${idx}:a]volume=0.22[bgm]`);
    mixLabels.push('[bgm]');
    idx++;
  }

  for (let i = 0; i < timings.shots.length; i++) {
    const tShot = timings.shots[i];
    const sShot = story.shots[i] || {};
    const delayMs = Math.round(tShot.startSec * 1000);

    const vPath = path.join(ROOT, tShot.audioFile);
    if (fs.existsSync(vPath)) {
      inputs.push('-i', vPath);
      filterParts.push(`[${idx}:a]adelay=${delayMs}|${delayMs},volume=1.08[v${i}]`);
      mixLabels.push(`[v${i}]`);
      idx++;
    }

    if (sShot.sfx) {
      const sPath = path.join(ROOT, 'audio', 'sfx', `${sShot.sfx}.wav`);
      if (fs.existsSync(sPath)) {
        inputs.push('-i', sPath);
        filterParts.push(`[${idx}:a]adelay=${delayMs}|${delayMs},volume=0.52[sfx${i}]`);
        mixLabels.push(`[sfx${i}]`);
        idx++;
      }
    }
  }

  filterParts.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=2:normalize=0,alimiter=limit=0.95[aout]`);

  run('ffmpeg', [
    '-y', ...inputs,
    '-filter_complex', filterParts.join(';'),
    '-map', '0:v:0', '-map', '[aout]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-shortest', '-movflags', '+faststart',
    finalVideo
  ]);

  console.log(`[Merge] Final video ready: ${finalVideo}`);
  process.exit(0);
}

main();
