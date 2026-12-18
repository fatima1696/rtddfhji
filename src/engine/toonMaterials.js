import * as THREE from 'three';

let sharedGrad = null;
const outlineCache = new Map();

export function getToonGradientMap() {
  if (sharedGrad) return sharedGrad;
  const data = new Uint8Array([
    115, 115, 115, 255,
    198, 198, 198, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedGrad = tex;
  return tex;
}

export function makeToonMat(color, opts = {}) {
  return new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap: getToonGradientMap(),
    map: opts.map || null,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide
  });
}

export function getOutlineMat(hex = 0x161618) {
  if (!outlineCache.has(hex)) {
    outlineCache.set(hex, new THREE.MeshBasicMaterial({ color: hex, side: THREE.BackSide }));
  }
  return outlineCache.get(hex);
}

export function createCelMesh(geo, color, opts = {}) {
  const {
    map = null,
    outlineScale = 1.045,
    outlineColor = 0x161618,
    noOutline = false,
    isThin = false,
    transparent = false,
    opacity = 1
  } = opts;

  const mesh = new THREE.Mesh(geo, makeToonMat(color, { map, transparent, opacity }));
  mesh.castShadow = !isThin;
  mesh.receiveShadow = true;

  if (!noOutline) {
    const out = new THREE.Mesh(geo, getOutlineMat(outlineColor));
    out.scale.setScalar(outlineScale);
    out.castShadow = false;
    out.receiveShadow = false;
    mesh.add(out);
  }
  return mesh;
}

export function createBacteriumMesh(bodyHex = 0x39c44b) {
  const group = new THREE.Group();
  const body = createCelMesh(new THREE.CapsuleGeometry(0.22, 0.44, 8, 16), bodyHex, { outlineScale: 1.08 });
  body.rotation.z = Math.PI / 2;
  group.add(body);

  // Cute stylized googly eyes matching the reference cutaway
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const ex of [-0.14, 0.14]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), whiteMat);
    eye.position.set(ex, 0.08, 0.21);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), pupilMat);
    pupil.position.set(ex, 0.08, 0.28);
    group.add(eye, pupil);
  }
  return group;
}
