import * as THREE from 'three';
import { createCelMesh, createBacteriumMesh } from '../engine/toonMaterials.js';

export class TreatmentPlantScene {
  constructor() {
    this.group = new THREE.Group();
    this._buildBarScreen();
    this._buildSettling();
    this._buildAeration();
    this._buildCleanOutflow();
  }

  _buildBarScreen() {
    this.screenGroup = new THREE.Group();
    const channel = createCelMesh(new THREE.BoxGeometry(10, 1.4, 2.4), 0x9aa0a6);
    channel.position.y = 0.4;
    const water = createCelMesh(new THREE.BoxGeometry(9.6, 0.9, 2.0), 0x82542e, { noOutline: true });
    water.position.y = 0.65;
    this.screenGroup.add(channel, water);

    // Angled steel rake bars (shadows disabled to prevent thin-bar flicker)
    for (let i = -3; i <= 3; i++) {
      const bar = createCelMesh(new THREE.BoxGeometry(0.11, 2.3, 0.11), 0xcfd6dc, { isThin: true });
      bar.position.set(0, 1.35, i * 0.28);
      bar.rotation.z = -0.35;
      this.screenGroup.add(bar);
    }

    // Caught white debris cubes on upstream side
    for (let i = 0; i < 6; i++) {
      const trash = createCelMesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), i % 2 === 0 ? 0xf2f2f2 : 0xd9a84c, { isThin: true });
      trash.position.set(-0.6 - (i % 3) * 0.32, 1.15, -0.6 + Math.floor(i / 3) * 0.8);
      this.screenGroup.add(trash);
    }
    this.group.add(this.screenGroup);
  }

  _buildSettling() {
    this.settlingGroup = new THREE.Group();
    const water = createCelMesh(new THREE.BoxGeometry(9, 2.2, 1.8), 0x7a5735, { noOutline: true, transparent: true, opacity: 0.9 });
    water.position.y = 0.9;
    const floor = createCelMesh(new THREE.BoxGeometry(9.2, 0.3, 2.2), 0xadb3b8);
    floor.position.y = -0.3;
    this.settlingGroup.add(water, floor);

    // Yellow floating grease blobs
    this.grease = [];
    for (let i = 0; i < 5; i++) {
      const g = createCelMesh(new THREE.SphereGeometry(0.32, 12, 10), 0xf2ca30);
      g.scale.set(1.25, 0.65, 1.0);
      g.position.set(-2.2 + i * 1.1, 1.95, 0.95);
      this.settlingGroup.add(g);
      this.grease.push(g);
    }

    // Heavy settling sludge mounds
    for (let i = 0; i < 4; i++) {
      const s = createCelMesh(new THREE.SphereGeometry(0.42, 12, 10), 0x5c3a1c);
      s.scale.set(1.4, 0.62, 0.9);
      s.position.set(-2.0 + i * 1.35, -0.02, 0.92);
      this.settlingGroup.add(s);
    }
    this.group.add(this.settlingGroup);
  }

  _buildAeration() {
    this.aerationGroup = new THREE.Group();
    const water = createCelMesh(new THREE.BoxGeometry(10, 2.8, 1.8), 0x87623d, { noOutline: true });
    water.position.y = 1.0;
    this.aerationGroup.add(water);

    this.greenMicrobes = [];
    for (let i = 0; i < 4; i++) {
      const b = createBacteriumMesh(0x37c847);
      b.position.set(-1.8 + i * 1.25, 0.7 + (i % 2) * 0.75, 1.0);
      this.aerationGroup.add(b);
      this.greenMicrobes.push(b);
    }

    this.bubbles = [];
    for (let i = 0; i < 16; i++) {
      const bub = createCelMesh(new THREE.SphereGeometry(0.11, 10, 8), 0xffffff, { isThin: true, noOutline: true });
      bub.position.set(-2.8 + (i * 0.4), (i % 5) * 0.45, 1.08);
      this.aerationGroup.add(bub);
      this.bubbles.push(bub);
    }
    this.group.add(this.aerationGroup);
  }

  _buildCleanOutflow() {
    this.cleanGroup = new THREE.Group();
    const slab = createCelMesh(new THREE.BoxGeometry(12, 0.4, 14), 0xcfd4d8, { noOutline: true });
    slab.position.y = -0.2;
    const chute = createCelMesh(new THREE.BoxGeometry(1.5, 0.25, 8.5), 0x2da7d6, { noOutline: true });
    chute.position.set(0, 0.14, 0);
    const river = createCelMesh(new THREE.BoxGeometry(16, 0.35, 3.6), 0x2295c4, { noOutline: true });
    river.position.set(0, 0.05, -5.2);
    this.cleanGroup.add(slab, chute, river);
    this.group.add(this.cleanGroup);
  }

  update(shot, localTime) {
    this.screenGroup.visible = shot.mode === 'bar_screen';
    this.settlingGroup.visible = shot.mode === 'settling';
    this.aerationGroup.visible = shot.mode === 'aeration';
    this.cleanGroup.visible = shot.mode === 'clean_outflow';

    if (shot.mode === 'settling') {
      this.grease.forEach((g, i) => { g.position.y = 1.92 + Math.sin(localTime * 2.5 + i) * 0.06; });
    } else if (shot.mode === 'aeration') {
      this.greenMicrobes.forEach((b, i) => {
        b.position.x = -1.6 + i * 1.1 + Math.sin(localTime * 2.2 + i) * 0.22;
        b.position.y = 0.8 + Math.cos(localTime * 2.8 + i) * 0.18;
      });
      this.bubbles.forEach((bub, i) => {
        bub.position.y = ((localTime * 1.2 + i * 0.25) % 2.5) - 0.1;
      });
    }
  }
}
