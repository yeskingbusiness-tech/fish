/**
 * Ghost customer definitions — supernatural patrons with behavioral constraints.
 */

import * as THREE from 'three';
import { CONSTRAINT } from './recipes.js';

export const GHOST_DEFS = [
  {
    id: 'ghost', name: 'The Floater', type: 'ghost', color: 0xffffff,
    constraint: CONSTRAINT.NO_BLOCKING, basePatience: 100, preferred: ['burger', 'soda'],
  },
  {
    id: 'witch', name: 'Madame Crust', type: 'witch', color: 0xa78bfa,
    constraint: CONSTRAINT.INGREDIENT_ORDER, basePatience: 110, preferred: ['pizza', 'elixir'],
  },
  {
    id: 'demon', name: 'Ember', type: 'demon', color: 0xef4444,
    constraint: CONSTRAINT.EXTRA_SPICY, basePatience: 80, preferred: ['burger', 'pizza'],
  },
  {
    id: 'mummy', name: 'Wrapstar', type: 'mummy', color: 0xfacc15,
    constraint: CONSTRAINT.FAST_DECAY, basePatience: 60, preferred: ['elixir', 'dessert'],
  },
];

export class Ghost {
  constructor(id, def, order, x, z) {
    this.id = id;
    this.def = def;
    this.order = order;
    this.x = x;
    this.z = z;
    this.position = new THREE.Vector3(x, 0, z);
    this.bob = 0;
    this.served = false;
    this.mesh = null;
  }

  createMesh() {
    const group = new THREE.Group();
    const color = this.def.color;

    // Ghost sheet body
    const sheet = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 10, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color, roughness: 0.3 })
    );
    dome.position.y = 0.5;
    sheet.add(dome);
    const drape = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 1.3, 8),
      new THREE.MeshStandardMaterial({ color, roughness: 0.3 })
    );
    drape.rotation.x = Math.PI;
    drape.position.y = -0.05;
    sheet.add(drape);
    sheet.position.y = 1.0;
    group.add(sheet);

    // Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), eyeMat);
    eyeL.position.set(-0.32, 0.45, 0.9);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), eyeMat);
    eyeR.position.set(0.32, 0.45, 0.9);
    sheet.add(eyeL, eyeR);

    group.position.copy(this.position);
    group.position.y = 1.0;
    group.castShadow = true;
    group.receiveShadow = true;
    this.mesh = group;
    return group;
  }

  update(dt) {
    this.bob += dt * 4;
    if (this.mesh) {
      this.mesh.position.y = 1.0 + Math.sin(this.bob) * 0.25;
      this.mesh.rotation.y += dt * 0.5;
    }
  }

  getPatiencePercent() {
    return this.order.patienceRemaining / this.order.maxPatience;
  }
}
