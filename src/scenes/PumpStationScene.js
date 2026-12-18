import * as THREE from 'three';
import { createCelMesh } from '../engine/toonMaterials.js';

export class PumpStationScene {
  constructor() {
    this.group = new THREE.Group();

    // Underground soil cutaway wall
    const soil = createCelMesh(new THREE.BoxGeometry(16, 10, 0.6), 0x9b6b3e, { noOutline: true });
    soil.position.set(0, 0.5, -1.8);
    this.group.add(soil);

    // Sloped gravity pipe
    this.pipeGroup = new THREE.Group();
    const pipe = createCelMesh(new THREE.CylinderGeometry(0.65, 0.65, 11, 20), 0x8d9aa6);
    pipe.rotation.z = Math.PI / 2 - 0.14;
    pipe.position.set(0, 0.2, 0);
    const liquid = createCelMesh(new THREE.CylinderGeometry(0.5, 0.5, 11.1, 18), 0x704623, { noOutline: true });
    liquid.rotation.z = Math.PI / 2 - 0.14;
    liquid.position.set(0, 0.12, 0.08);
    this.pipeGroup.add(pipe, liquid);
    this.group.add(this.pipeGroup);

    // Electric royal-blue lift pumps
    this.pumpGroup = new THREE.Group();
    const platform = createCelMesh(new THREE.BoxGeometry(7.2, 0.45, 3.0), 0x8e887f);
    platform.position.y = -0.25;
    this.pumpGroup.add(platform);

    this.pumps = [];
    for (const px of [-1.25, 1.25]) {
      const motor = createCelMesh(new THREE.CylinderGeometry(0.52, 0.52, 1.05, 18), 0x265ce8);
      motor.rotation.x = Math.PI / 2;
      motor.position.set(px, 0.8, 0.2);

      const riserCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px, 0.8, 0.2),
        new THREE.Vector3(px, 2.2, 0.0),
        new THREE.Vector3(px + 0.35, 3.1, -0.3)
      ]);
      const riser = createCelMesh(new THREE.TubeGeometry(riserCurve, 18, 0.14, 10, false), 0x2d8a4e, { isThin: true });
      this.pumpGroup.add(motor, riser);
      this.pumps.push(motor);
    }
    this.group.add(this.pumpGroup);
  }

  update(shot, localTime) {
    const isSlope = shot.mode === 'sloped_pipe';
    this.pipeGroup.visible = isSlope;
    this.pumpGroup.visible = !isSlope;
    if (!isSlope) {
      this.pumps.forEach((m, i) => {
        m.position.y = 0.8 + Math.sin(localTime * 24 + i) * 0.025;
      });
    }
  }
}
