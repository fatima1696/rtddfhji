import * as THREE from 'three';
import { createCelMesh, createBacteriumMesh } from '../engine/toonMaterials.js';

export class DigesterBiogasScene {
  constructor() {
    this.group = new THREE.Group();
    const grass = createCelMesh(new THREE.BoxGeometry(20, 0.3, 18), 0x3f9d28, { noOutline: true });
    grass.position.y = -0.15;
    this.group.add(grass);

    // Egg-shaped anaerobic digester cutaway
    const shell = createCelMesh(new THREE.SphereGeometry(2.1, 24, 20), 0xb8c5d9, { transparent: true, opacity: 0.45 });
    shell.scale.set(0.95, 1.32, 0.72);
    shell.position.set(-0.2, 2.55, 0);
    this.group.add(shell);

    const sludge = createCelMesh(new THREE.CylinderGeometry(1.75, 1.25, 2.0, 20), 0x704623, { noOutline: true });
    sludge.position.set(-0.2, 1.6, 0.1);
    this.group.add(sludge);

    // Purple anaerobic microbes
    this.purpleMicrobes = [];
    for (let i = 0; i < 5; i++) {
      const b = createBacteriumMesh(0xb25cf2);
      b.scale.setScalar(0.65);
      b.position.set(-0.55 + (i % 2) * 0.7, 1.15 + i * 0.36, 0.9);
      this.group.add(b);
      this.purpleMicrobes.push(b);
    }

    // Yellow methane gas pipe routing to generator
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, 5.1, 0),
      new THREE.Vector3(2.2, 5.1, 0),
      new THREE.Vector3(2.2, 1.5, 0),
      new THREE.Vector3(3.1, 1.5, 0)
    ]);
    const methanePipe = createCelMesh(new THREE.TubeGeometry(pipeCurve, 26, 0.16, 10, false), 0xf2c94c);
    this.group.add(methanePipe);

    // Glowing yellow-green methane bubbles rising to dome
    this.gasBubbles = [];
    for (let i = 0; i < 10; i++) {
      const g = createCelMesh(new THREE.SphereGeometry(0.16, 10, 8), 0xd8f04a, { isThin: true, noOutline: true });
      g.position.set(-0.8 + (i % 4) * 0.42, 3.0 + Math.floor(i / 4) * 0.35, 0.65);
      this.group.add(g);
      this.gasBubbles.push(g);
    }

    // Biogas generator housing block
    this.generator = createCelMesh(new THREE.BoxGeometry(2.2, 1.8, 1.8), 0xd94b3b);
    this.generator.position.set(3.4, 0.9, 0);
    const bolt = createCelMesh(new THREE.OctahedronGeometry(0.38, 0), 0xffe44d, { noOutline: true });
    bolt.position.set(3.4, 2.35, 0);
    this.bolt = bolt;
    this.group.add(this.generator, bolt);
  }

  update(_shot, localTime) {
    this.purpleMicrobes.forEach((b, i) => {
      b.position.x = -0.35 + Math.sin(localTime * 2.1 + i * 1.4) * 0.45;
    });
    this.gasBubbles.forEach((g, i) => {
      g.position.y = 2.75 + ((localTime * 0.9 + i * 0.3) % 1.9);
    });
    this.bolt.rotation.y = localTime * 3.5;
  }
}
