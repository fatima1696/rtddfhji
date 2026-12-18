import * as THREE from 'three';
import { createCelMesh } from '../engine/toonMaterials.js';

export class StreetSewerScene {
  constructor() {
    this.group = new THREE.Group();
    this._buildStreet();
    this._buildOuthouse();
    this._buildBrickChannel();
    this._buildRiver();
  }

  _buildStreet() {
    this.streetGroup = new THREE.Group();
    const grass = createCelMesh(new THREE.BoxGeometry(20, 0.3, 22), 0x3f9d28, { noOutline: true });
    grass.position.y = -0.15;
    const road = createCelMesh(new THREE.BoxGeometry(4.2, 0.14, 22), 0x7b4c28);
    road.position.y = 0.02;
    this.streetGroup.add(grass, road);

    // Suburban houses lining both sides
    for (const side of [-1, 1]) {
      for (const z of [-4.5, 0, 4.5]) {
        const house = new THREE.Group();
        const body = createCelMesh(new THREE.BoxGeometry(3.2, 2.6, 3.2), side < 0 ? 0xf2f0eb : 0xdcb464);
        body.position.y = 1.3;
        const roof = createCelMesh(new THREE.ConeGeometry(2.7, 1.5, 4), 0x4b4744);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 3.35;
        house.add(body, roof);
        house.position.set(side * 4.4, 0, z);
        this.streetGroup.add(house);
      }
    }

    // Stink fume waves rising from street
    this.fumes = [];
    for (let i = 0; i < 6; i++) {
      const f = createCelMesh(new THREE.TorusKnotGeometry(0.18, 0.05, 24, 6, 1, 2), 0x7be03e, { isThin: true, noOutline: true });
      f.position.set((i % 2 === 0 ? -0.9 : 0.9), 1.0 + (i % 3) * 0.5, -2.5 + i * 1.1);
      this.streetGroup.add(f);
      this.fumes.push(f);
    }
    this.group.add(this.streetGroup);
  }

  _buildOuthouse() {
    this.outhouseGroup = new THREE.Group();
    // Earthen cutaway soil block
    const soil = createCelMesh(new THREE.BoxGeometry(10, 4.5, 2.6), 0x9b6b3e, { noOutline: true });
    soil.position.set(0, -2.25, -0.4);
    const grassCap = createCelMesh(new THREE.BoxGeometry(10, 0.25, 2.8), 0x3f9d28, { noOutline: true });
    grassCap.position.set(0, 0.05, -0.4);
    this.outhouseGroup.add(soil, grassCap);

    // Cutaway rectangular pit cavity
    const pitBack = createCelMesh(new THREE.BoxGeometry(2.0, 2.6, 0.2), 0x5c3a1e, { noOutline: true });
    pitBack.position.set(0, -1.4, 0.9);
    this.pitFill = createCelMesh(new THREE.BoxGeometry(1.9, 1.0, 0.8), 0x6b4322);
    this.pitFill.position.set(0, -2.1, 1.1);
    this.outhouseGroup.add(pitBack, this.pitFill);

    // Wooden blue-interior outhouse cabin
    const cabin = createCelMesh(new THREE.BoxGeometry(1.75, 2.8, 1.5), 0x6e4f37);
    cabin.position.set(0, 1.5, 0);
    const roof = createCelMesh(new THREE.BoxGeometry(2.15, 0.2, 1.9), 0x3c434d);
    roof.position.set(0, 2.98, 0);
    this.outhouseGroup.add(cabin, roof);
    this.group.add(this.outhouseGroup);
  }

  _buildBrickChannel() {
    this.channelGroup = new THREE.Group();
    const ground = createCelMesh(new THREE.BoxGeometry(16, 0.4, 16), 0x3f9d28, { noOutline: true });
    ground.position.y = -0.2;
    const archLeft = createCelMesh(new THREE.BoxGeometry(1.4, 0.9, 10), 0xa8643a);
    archLeft.position.set(-1.3, 0.45, 0);
    const archRight = archLeft.clone();
    archRight.position.x = 1.3;
    const flow = createCelMesh(new THREE.BoxGeometry(1.4, 0.35, 10), 0x704623, { noOutline: true });
    flow.position.set(0, 0.18, 0);
    this.channelGroup.add(ground, archLeft, archRight, flow);
    this.group.add(this.channelGroup);
  }

  _buildRiver() {
    this.riverGroup = new THREE.Group();
    const bank = createCelMesh(new THREE.BoxGeometry(18, 0.6, 16), 0x3f9d28, { noOutline: true });
    bank.position.set(0, -0.3, -2.5);
    const river = createCelMesh(new THREE.BoxGeometry(18, 0.5, 6), 0x2da7d6, { noOutline: true });
    river.position.set(0, -0.1, 2.0);
    this.pollutionPlume = createCelMesh(new THREE.BoxGeometry(5.5, 0.54, 4.2), 0x704b2b, { noOutline: true });
    this.pollutionPlume.position.set(-1.5, -0.05, 1.5);
    this.riverGroup.add(bank, river, this.pollutionPlume);
    this.group.add(this.riverGroup);
  }

  update(shot, localTime, progress) {
    this.streetGroup.visible = shot.mode === 'flooded_street';
    this.outhouseGroup.visible = shot.mode === 'outhouse';
    this.channelGroup.visible = shot.mode === 'brick_channel';
    this.riverGroup.visible = shot.mode === 'river_polluted';

    if (shot.mode === 'flooded_street') {
      this.fumes.forEach((f, idx) => {
        f.position.y = 0.8 + ((localTime * 0.8 + idx * 0.35) % 2.4);
        f.rotation.y = localTime * 2 + idx;
      });
    } else if (shot.mode === 'outhouse') {
      const h = 0.4 + progress * 2.15;
      this.pitFill.scale.y = h;
      this.pitFill.position.y = -2.6 + h * 0.5;
    } else if (shot.mode === 'river_polluted') {
      this.pollutionPlume.scale.x = 0.6 + progress * 1.4;
    }
  }
}
