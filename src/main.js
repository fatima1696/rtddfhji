import * as THREE from 'three';
import { createLightingRig } from './engine/lighting.js';
import { applyCameraPreset } from './engine/cameraRig.js';
import { buildCaptionTrack, renderCaptions } from './engine/captions.js';
import { createSceneRegistry } from './scenes/index.js';

async function loadJson(url, optional = false) {
  try {
    const res = await fetch(url);
    if (!res.ok) return optional ? null : Promise.reject(new Error(`HTTP ${res.status} ${url}`));
    return await res.json();
  } catch (e) {
    if (optional) return null;
    throw e;
  }
}

async function bootstrap() {
  const stage = document.getElementById('stage');
  const capEl = document.getElementById('captions');
  const calloutEl = document.getElementById('callout');

  const project = await loadJson('/project.json');
  const story = await loadJson('/story.json');
  const timings = await loadJson('/timings.json', true);
  const track = buildCaptionTrack(story, timings);

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  // Raise near plane to 0.25 to avoid Z-fighting flicker
  const camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.25, 100);
  const lighting = createLightingRig(scene);
  const scenes = createSceneRegistry(scene);

  function resize() {
    const w = stage.clientWidth || project.width;
    const h = stage.clientHeight || project.height;
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  function renderSync(frameIndex) {
    const clamped = Math.max(0, Math.min(track.totalFrames - 1, frameIndex));
    const seg = track.segments.find((s) => clamped >= s.startFrame && clamped <= s.endFrame) || track.segments[0];
    const localFrame = clamped - seg.startFrame;
    const localSec = localFrame / track.fps;
    const progress = localFrame / Math.max(1, seg.frameCount - 1);

    Object.entries(scenes).forEach(([k, m]) => { m.group.visible = k === seg.shot.scene; });
    lighting.setInterior(seg.shot.mode === 'harvest_table');
    applyCameraPreset(camera, seg.shot.camera, progress);

    const active = scenes[seg.shot.scene];
    if (active) active.update(seg.shot, localSec, progress);

    renderCaptions(capEl, calloutEl, seg, localSec, project.captionStyle?.maxWordsPerChunk || 4);
    renderer.render(scene, camera);
    renderer.getContext().finish();
  }

  window.__RENDER_FRAME__ = async (f) => {
    renderSync(f);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };
  window.__EXPLAINER_READY__ = true;

  if (new URLSearchParams(window.location.search).get('render') === '1') {
    renderSync(0);
    return;
  }

  let preview = 0;
  let last = performance.now();
  function loop(now) {
    preview = (preview + ((now - last) / 1000) * track.fps) % track.totalFrames;
    last = now;
    renderSync(Math.floor(preview));
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

bootstrap().catch(console.error);
