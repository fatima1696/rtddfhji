import * as THREE from 'three';

export function createLightingRig(scene) {
  scene.background = new THREE.Color(0x8ad6f5);
  scene.fog = new THREE.Fog(0x8ad6f5, 22, 60);

  const ambient = new THREE.AmbientLight(0xf6fbff, 1.08);
  scene.add(ambient);

  const key = new THREE.DirectionalLight(0xfff5de, 1.25);
  key.position.set(8, 14, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 42;
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xcbe8ff, 0.4);
  rim.position.set(-7, 6, -8);
  scene.add(rim);

  return {
    setInterior(isInterior) {
      if (isInterior) {
        scene.background.setHex(0xe8d9c5);
        scene.fog.color.setHex(0xe8d9c5);
      } else {
        scene.background.setHex(0x8ad6f5);
        scene.fog.color.setHex(0x8ad6f5);
      }
    }
  };
}
