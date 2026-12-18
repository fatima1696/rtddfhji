export function buildCaptionTrack(story, timings) {
  const fps = timings?.fps || 30;
  const segments = [];
  let cursor = 0;

  for (let i = 0; i < story.shots.length; i++) {
    const shot = story.shots[i];
    const tShot = timings?.shots?.[i];
    const startFrame = tShot ? tShot.startFrame : cursor;
    const frameCount = tShot ? tShot.frameCount : Math.round((shot.durationSec || 6) * fps);
    const endFrame = startFrame + frameCount - 1;
    cursor = endFrame + 1;

    let words = tShot?.words;
    if (!words || words.length === 0) {
      const tokens = shot.narration.trim().split(/\s+/);
      const step = ((frameCount / fps) * 0.92) / Math.max(1, tokens.length);
      words = tokens.map((word, idx) => ({ word, start: idx * step, end: (idx + 1) * step }));
    }

    segments.push({ shotIndex: i, shot, startFrame, endFrame, frameCount, words });
  }
  return { totalFrames: cursor, fps, segments };
}

export function renderCaptions(capEl, calloutEl, seg, localSec, maxWords = 4) {
  if (!seg) {
    capEl.innerHTML = '';
    calloutEl.style.display = 'none';
    return;
  }

  if (seg.shot.callout) {
    calloutEl.textContent = seg.shot.callout;
    calloutEl.style.display = 'block';
  } else {
    calloutEl.style.display = 'none';
  }

  const words = seg.words;
  let activeIdx = words.findIndex((w) => localSec >= w.start && localSec <= w.end + 0.08);
  if (activeIdx === -1) activeIdx = words.reduce((acc, w, idx) => (localSec >= w.start ? idx : acc), 0);

  const start = Math.floor(activeIdx / maxWords) * maxWords;
  const chunk = words.slice(start, start + maxWords);

  capEl.innerHTML = chunk
    .map((w, i) => `<span class="${start + i === activeIdx ? 'w active' : 'w'}">${w.word}</span>`)
    .join(' ');
}
