/**
 * Collision detection.
 * Player is a capsule (cylinder radius 0.35, height 1.7).
 * Walls and furniture are AABB boxes.
 */

import * as THREE from 'three';

export const PLAYER_RADIUS = 0.35;
export const PLAYER_HEIGHT = 1.7;

export class Collider {
  constructor() {
    this.obstacles = []; // { min: Vector3, max: Vector3, label: string }
  }

  addBox(minX, minY, minZ, maxX, maxY, maxZ, label = '') {
    this.obstacles.push({
      min: new THREE.Vector3(minX, minY, minZ),
      max: new THREE.Vector3(maxX, maxY, maxZ),
      label,
    });
  }

  /** Check if a position collides with any obstacle. */
  collides(x, z, radius = PLAYER_RADIUS) {
    // Player vertical range: feet at y=0, head at y=PLAYER_HEIGHT
    for (const obs of this.obstacles) {
      // X overlap (with radius)
      if (x + radius <= obs.min.x || x - radius >= obs.max.x) continue;
      // Z overlap (with radius)
      if (z + radius <= obs.min.z || z - radius >= obs.max.z) continue;
      // Y overlap: player [0, PLAYER_HEIGHT] vs obstacle [min.y, max.y]
      if (0 >= obs.max.y || PLAYER_HEIGHT <= obs.min.y) continue;
      return true;
    }
    return false;
  }

  /** Resolve movement: try desired, then slide along axes. */
  resolve(desiredX, desiredZ, currentX, currentZ, radius = PLAYER_RADIUS) {
    if (!this.collides(desiredX, desiredZ, radius)) {
      return { x: desiredX, z: desiredZ };
    }
    if (!this.collides(desiredX, currentZ, radius)) {
      return { x: desiredX, z: currentZ };
    }
    if (!this.collides(currentX, desiredZ, radius)) {
      return { x: currentX, z: desiredZ };
    }
    return { x: currentX, z: currentZ };
  }
}
