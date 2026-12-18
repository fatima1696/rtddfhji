import * as THREE from 'three';

function ease(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

const PRESETS = {
  street_pan:       { sp: [0, 3.8, 9.2],   ep: [0, 4.4, 7.6],   sl: [0, 1.1, -1],   el: [0, 1.0, -2.5] },
  outhouse_cutaway: { sp: [0, 1.5, 8.8],   ep: [0, 1.2, 7.6],   sl: [0, 0.5, 0],    el: [0, 0.3, 0] },
  trench_follow:    { sp: [-1.4, 3.4, 8.5],ep: [1.6, 3.2, 8.0], sl: [0, 0.8, 0],    el: [0.4, 0.8, 0] },
  river_pullback:   { sp: [0, 2.2, 6.2],   ep: [0, 3.6, 9.5],   sl: [0, 0.8, -1.0], el: [0, 0.6, -1.5] },
  pipe_slide:       { sp: [-2.2, 1.1, 7.6],ep: [2.2, 0.3, 7.6], sl: [-1.2, 0.4, 0], el: [1.2, -0.3, 0] },
  pump_push:        { sp: [0, 2.0, 7.8],   ep: [0, 1.8, 5.8],   sl: [0, 1.3, 0],    el: [0, 1.4, 0] },
  screen_closeup:   { sp: [-1.2, 2.3, 7.4],ep: [0.8, 1.9, 5.8], sl: [0, 1.0, 0],    el: [0, 1.0, 0] },
  settling_cutaway: { sp: [0, 1.8, 7.8],   ep: [0.4, 1.5, 6.6], sl: [0, 0.9, 0],    el: [0, 0.8, 0] },
  bacteria_macro:   { sp: [-1.0, 1.2, 6.2],ep: [1.0, 1.3, 5.8], sl: [-0.4, 1.0, 0], el: [0.4, 1.0, 0] },
  outflow_glide:    { sp: [0, 3.5, 8.6],   ep: [0, 2.5, 6.4],   sl: [0, 0.5, -1.5], el: [0, 0.4, -2.5] },
  digester_cutaway: { sp: [0, 2.8, 8.2],   ep: [0, 2.6, 6.9],   sl: [0, 2.1, 0],    el: [0, 2.1, 0] },
  generator_pan:    { sp: [-1.4, 2.5, 8.2],ep: [2.4, 2.1, 6.8], sl: [-0.6, 1.7, 0], el: [1.8, 1.5, 0] },
  rollers_pan:      { sp: [-1.8, 2.3, 7.8],ep: [1.8, 2.1, 7.0], sl: [-0.6, 1.5, 0], el: [0.6, 1.5, 0] },
  loop_pullback:    { sp: [0, 2.2, 5.8],   ep: [0, 2.9, 7.8],   sl: [0, 1.3, 0],    el: [0, 1.3, 0] }
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _la = new THREE.Vector3();
const _lb = new THREE.Vector3();

export function applyCameraPreset(camera, name, progress) {
  const p = PRESETS[name] || PRESETS.street_pan;
  const k = ease(progress);
  _a.set(...p.sp); _b.set(...p.ep);
  camera.position.lerpVectors(_a, _b, k);
  _la.set(...p.sl); _lb.set(...p.el);
  _la.lerp(_lb, k);
  camera.lookAt(_la);
}
