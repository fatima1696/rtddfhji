#!/usr/bin/env node
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function parseArgs() {
  const args = process.argv.slice(2);
  let chunk = 0;
  let totalChunks = 1;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--chunk') chunk = Number(args[++i]);
    if (args[i] === '--total-chunks') totalChunks = Number(args[++i]);
  }
  return { chunk, totalChunks };
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Vite server did not respond at ${url}`);
}

function killProcessTree(child) {
  if (!child || child.killed) return;
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    try { child.kill('SIGKILL'); } catch { /* ignore */ }
  }
}

async function main() {
  const { chunk, totalChunks } = parseArgs();
  const project = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/project.json'), 'utf8'));
  const timingsPath = path.join(ROOT, 'config/timings.json');
  const story = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/story.json'), 'utf8'));

  const fps = project.fps || 30;
  const width = Number(process.env.RENDER_WIDTH || project.width || 1080);
  const height = Number(process.env.RENDER_HEIGHT || project.height || 1920);

  const totalFrames = fs.existsSync(timingsPath)
    ? JSON.parse(fs.readFileSync(timingsPath, 'utf8')).totalFrames
    : Math.round(story.shots.reduce((sum, s) => sum + (s.durationSec || 6), 0) * fps);

  const perChunk = Math.ceil(totalFrames / totalChunks);
  const startFrame = chunk * perChunk;
  const endFrame = Math.min(totalFrames - 1, startFrame + perChunk - 1);

  fs.mkdirSync(path.join(ROOT, 'chunks'), { recursive: true });
  const outMp4 = path.join(ROOT, 'chunks', `chunk_${chunk}.mp4`);

  if (startFrame > endFrame) {
    console.log(`[Chunk ${chunk}] Empty frame range; skipping.`);
    process.exit(0);
  }

  console.log(`[Chunk ${chunk}/${totalChunks}] Rendering frames ${startFrame}..${endFrame} (${width}x${height} @ ${fps}fps)`);

  const port = 5173 + chunk;
  const vite = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: ROOT,
    detached: true,
    stdio: 'ignore'
  });

  let browser;
  let ffmpeg;

  try {
    const baseUrl = `http://127.0.0.1:${port}/?render=1`;
    await waitForServer(baseUrl);

    browser = await chromium.launch({
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--no-sandbox'
      ]
    });

    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__EXPLAINER_READY__ === true, null, { timeout: 30000 });

    ffmpeg = spawn(
      'ffmpeg',
      [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'png',
        '-r', String(fps),
        '-i', '-',
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-preset', 'medium',
        '-crf', '18',
        outMp4
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] }
    );

    const ffmpegDone = new Promise((resolve, reject) => {
      ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
      ffmpeg.on('error', reject);
    });

    for (let frame = startFrame; frame <= endFrame; frame++) {
      await page.evaluate(async (f) => { await window.__RENDER_FRAME__(f); }, frame);
      const pngBuffer = await page.screenshot({ type: 'png' });
      if (!ffmpeg.stdin.write(pngBuffer)) {
        await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
      }
      if ((frame - startFrame) % 60 === 0 || frame === endFrame) {
        console.log(`[Chunk ${chunk}] Frame ${frame}/${endFrame}`);
      }
    }

    ffmpeg.stdin.end();
    await ffmpegDone;
    console.log(`[Chunk ${chunk}] Saved ${outMp4}`);
  } finally {
    if (browser) await browser.close();
    killProcessTree(vite);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
