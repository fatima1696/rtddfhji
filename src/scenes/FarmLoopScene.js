import * as THREE from 'three';
import { createCelMesh } from '../engine/toonMaterials.js';

export class FarmLoopScene {
  constructor() {
    this.group = new THREE.Group();
    this._buildBeltPress();
    this._buildHarvestAndTable();
  }

  _buildBeltPress() {
    this.pressGroup = new THREE.Group();
    const grass = createCelMesh(new THREE.BoxGeometry(20, 0.3, 18), 0x3f9d28, { noOutline: true });
    grass.position.y = -0.15;
    this.pressGroup.add(grass);

    const frame = createCelMesh(new THREE.BoxGeometry(7.2, 0.65, 2.2), 0x265ce8);
    frame.position.set(0, 1.65, 0);
    this.pressGroup.add(frame);

    this.rollers = [];
    for (let i = 0; i < 4; i++) {
      const r = createCelMesh(new THREE.CylinderGeometry(0.36, 0.36, 2.4, 16), 0xedf2f5);
      r.rotation.x = Math.PI / 2;
      r.position.set(-2.1 + i * 1.4, 1.62 + (i % 2) * 0.25, 0.05);
      this.pressGroup.add(r);
      this.rollers.push(r);
    }

    const cake = createCelMesh(new THREE.BoxGeometry(6.8, 0.14, 1.6), 0x82542e);
    cake.position.set(0, 1.68, 0);
    this.pressGroup.add(cake);
    this.group.add(this.pressGroup);
  }

  _buildHarvestAndTable() {
    this.tableGroup = new THREE.Group();
    const soil = createCelMesh(new THREE.BoxGeometry(16, 0.3, 16), 0xa87c52, { noOutline: true });
    soil.position.y = -0.15;
    this.tableGroup.add(soil);

    // Growing wheat sprouts
    this.sprouts = [];
    for (let i = -2; i <= 2; i++) {
      const stem = createCelMesh(new THREE.CylinderGeometry(0.06, 0.08, 1.2, 8), 0x45b832, { isThin: true });
      stem.position.set(i * 0.8, 0.55, -2.0);
      this.tableGroup.add(stem);
      this.sprouts.push(stem);
    }

    // Wooden dining table + plate + bread loaf
    const top = createCelMesh(new THREE.BoxGeometry(3.2, 0.22, 1.8), 0xc4691f);
    top.position.set(0, 1.25, 0.8);
    const legL = createCelMesh(new THREE.BoxGeometry(0.2, 1.2, 0.2), 0x8c4610);
    legL.position.set(-1.3, 0.6, 0.8);
    const legR = legL.clone();
    legR.position.x = 1.3;
    const plate = createCelMesh(new THREE.CylinderGeometry(0.55, 0.48, 0.08, 16), 0xf5f5f5);
    plate.position.set(0, 1.4, 0.8);
    const loaf = createCelMesh(new THREE.SphereGeometry(0.38, 14, 12), 0x874e23);
    loaf.scale.set(1.25, 0.72, 0.85);
    loaf.position.set(0, 1.56, 0.8);
    this.tableGroup.add(top, legL, legR, plate, loaf);

    // Floating heart icon symbolizing plant nutrients
    this.heart = createCelMesh(new THREE.OctahedronGeometry(0.26, 0), 0xff6b9e, { noOutline: true });
    this.heart.position.set(0, 2.3, -1.6);
    this.tableGroup.add(this.heart);
    this.group.add(this.tableGroup);
  }

  update(shot, localTime, progress) {
    const isPress = shot.mode === 'belt_press';
    this.pressGroup.visible = isPress;
    this.tableGroup.visible = !isPress;

    if (isPress) {
      this.rollers.forEach((r, i) => {
        r.rotation.y = (i % 2 === 0 ? 1 : -1) * localTime * 3.0;
      });
    } else {
      this.sprouts.forEach((s) => { s.scale.y = 0.6 + progress * 0.7; });
      this.heart.position.y = 2.0 + Math.sin(localTime * 3.2) * 0.25;
      this.heart.rotation.y = localTime * 2.5;
    }
  }
}
