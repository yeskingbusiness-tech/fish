/**
 * Building construction — the restaurant structure.
 * Proper human scale: ceilings ~3m, doorways ~2m tall x 0.9m wide.
 * Rooms: lobby, dining, kitchen, storage.
 */

import * as THREE from 'three';

export function addWall(scene, x, y, z, rx, ry, w, h, mat, wallT = 0.3) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

export function buildBuilding(scene, matWall, matWallTrim, matFloorTile, matFloorTileDark, matWood, matGlass) {
  const WALL_H = 3.0;   // proper ceiling height - human scale
  const WALL_T = 0.3;
  const colliders = [];

  // ===== Floor (checkered 30x30 tiles) =====
  const tileSize = 2;
  const tilesX = 30, tilesZ = 30;
  const floorGroup = new THREE.Group();
  for (let z = 0; z < tilesZ; z++) {
    for (let x = 0; x < tilesX; x++) {
      const isLight = (x + z) % 2 === 0;
      const tile = new THREE.Mesh(
        new THREE.PlaneGeometry(tileSize, tileSize),
        isLight ? matFloorTile : matFloorTileDark
      );
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(
        (x - tilesX / 2) * tileSize + tileSize / 2,
        0.02,
        (z - tilesZ / 2) * tileSize + tileSize / 2
      );
      tile.receiveShadow = true;
      floorGroup.add(tile);
    }
  }
  scene.add(floorGroup);

  // ===== Ceiling =====
  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(60, WALL_T, 60),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6, side: THREE.DoubleSide })
  );
  ceil.position.set(0, WALL_H, 0);
  ceil.receiveShadow = true;
  scene.add(ceil);

  // ===== Exterior walls =====
  addWall(scene, 0, WALL_H/2, -30, 0, 0, 60, WALL_H, matWall);           // back
  addWall(scene, -30, WALL_H/2, 0, 0, -Math.PI/2, 60, WALL_H, matWall);  // left
  addWall(scene, 30, WALL_H/2, 0, 0, Math.PI/2, 60, WALL_H, matWall);    // right
  // Front wall with door opening
  addWall(scene, -16, WALL_H/2, 30, 0, 0, 12, WALL_H, matWall);   // left of door
  addWall(scene, 16, WALL_H/2, 30, 0, 0, 12, WALL_H, matWall);    // right of door

  // Wall trim (red stripe)
  function addTrim(x, y, z, rx, ry, w, h) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, WALL_T + 0.02), matWallTrim);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    scene.add(m);
  }
  addTrim(0, WALL_H - 0.7, -30, 0, 0, 60, 0.35);
  addTrim(0, WALL_H - 0.7, 30, 0, 0, 60, 0.35);
  addTrim(-30, WALL_H - 0.7, 0, 0, -Math.PI/2, 60, 0.35);
  addTrim(30, WALL_H - 0.7, 0, 0, Math.PI/2, 60, 0.35);

  // ===== Entrance door =====
  const doorGroup = new THREE.Group();
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8, WALL_T), new THREE.MeshStandardMaterial({ color: 0x7f8c8d, metalness: 0.8, roughness: 0.2 }));
  doorFrame.position.set(0, WALL_H/2 - 0.5, 30.2);
  doorFrame.castShadow = true;
  doorGroup.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.2, 0.2), new THREE.MeshStandardMaterial({ color: 0x2d1b1b, roughness: 0.7 }));
  door.position.set(0, WALL_H/2 - 1.2, 30.31);
  door.castShadow = true;
  doorGroup.add(door);
  scene.add(doorGroup);

  // Colliders for exterior walls
  colliders.push({ min: new THREE.Vector3(-30, 0, -30), max: new THREE.Vector3(30, WALL_H, -29.6), label: 'backWall' });
  colliders.push({ min: new THREE.Vector3(-30.4, 0, -30), max: new THREE.Vector3(-30, WALL_H, 30), label: 'leftWall' });
  colliders.push({ min: new THREE.Vector3(30, 0, -30), max: new THREE.Vector3(30.4, WALL_H, 30), label: 'rightWall' });
  colliders.push({ min: new THREE.Vector3(-30, 0, 29.6), max: new THREE.Vector3(-16, WALL_H, 30.4), label: 'frontWallLeft' });
  colliders.push({ min: new THREE.Vector3(16, 0, 29.6), max: new THREE.Vector3(30, WALL_H, 30.4), label: 'frontWallRight' });

  // ===== Interior dividers =====
  addWall(scene, -14, WALL_H/2, -10, 0, 0, 10, WALL_H, matWall);  // kitchen left
  addWall(scene, 14, WALL_H/2, -10, 0, 0, 10, WALL_H, matWall);   // kitchen right
  colliders.push({ min: new THREE.Vector3(-19, 0, -10.2), max: new THREE.Vector3(-9, WALL_H, -9.8), label: 'kitchenDividerLeft' });
  colliders.push({ min: new THREE.Vector3(9, 0, -10.2), max: new THREE.Vector3(19, WALL_H, -9.8), label: 'kitchenDividerRight' });

  addWall(scene, -14, WALL_H/2, 10, 0, 0, 8, WALL_H, matWall);    // lobby left
  addWall(scene, 14, WALL_H/2, 10, 0, 0, 8, WALL_H, matWall);     // lobby right
  colliders.push({ min: new THREE.Vector3(-19, 0, 9.8), max: new THREE.Vector3(-9, WALL_H, 10.2), label: 'lobbyDividerLeft' });
  colliders.push({ min: new THREE.Vector3(9, 0, 9.8), max: new THREE.Vector3(19, WALL_H, 10.2), label: 'lobbyDividerRight' });

  // Storage room divider
  addWall(scene, 28, WALL_H/2, -10, 0, -Math.PI/2, 20, WALL_H, matWall);
  colliders.push({ min: new THREE.Vector3(27.6, 0, -10), max: new THREE.Vector3(30.4, WALL_H, 10), label: 'storageDivider' });

  // ===== Windows (back wall of kitchen) =====
  for (let x = -16; x <= 16; x += 8) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1, 6, WALL_T), new THREE.MeshStandardMaterial({ color: 0x7f8c8d, metalness: 0.8, roughness: 0.2 }));
    frame.position.set(x, WALL_H/2, -29.8);
    frame.castShadow = true;
    scene.add(frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 5), matGlass);
    glass.position.set(x, WALL_H/2 + 0.5, -29.81);
    glass.receiveShadow = true;
    scene.add(glass);
  }

  // ===== Outside view =====
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 }));
  outside.rotation.x = -Math.PI / 2;
  outside.position.set(0, 0.01, -34);
  scene.add(outside);
  for (let x = -20; x <= 20; x += 10) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0x333333 }));
    pole.position.set(x, 6, -36);
    scene.add(pole);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xfff0d0, emissiveIntensity: 3 }));
    lamp.position.set(x, 12, -36);
    scene.add(lamp);
  }

  // ===== Lobby bench =====
  const bench = new THREE.Group();
  const bseat = new THREE.Mesh(new THREE.BoxGeometry(4, 0.45, 1.4), matWood);
  bseat.position.set(0, 0.6, 24);
  bseat.castShadow = true;
  bseat.receiveShadow = true;
  bench.add(bseat);
  const bback = new THREE.Mesh(new THREE.BoxGeometry(4, 1.1, 0.2), matWood);
  bback.position.set(0, 1.25, 24.2);
  bback.castShadow = true;
  bench.add(bback);
  scene.add(bench);
  colliders.push({ min: new THREE.Vector3(-2.1, 0, 23.1), max: new THREE.Vector3(2.1, 1.25, 25.1), label: 'bench' });

  // ===== Neon sign =====
  const signGroup = new THREE.Group();
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(16, 2.5, 0.4), new THREE.MeshStandardMaterial({ color: 0x000000 }));
  signBack.position.set(0, 8.5, -29.7);
  signGroup.add(signBack);
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xff2e63, emissive: 0xff2e63, emissiveIntensity: 6, roughness: 0.1 });
  const makeTube = (w, h, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), tubeMat);
    m.position.set(x, y, -29.6);
    return m;
  };
  // D E A D   H U N G R Y
  signGroup.add(makeTube(0.3, 1.6, -4, 8.5));
  signGroup.add(makeTube(1.4, 0.25, -3.3, 9.8));
  signGroup.add(makeTube(1.4, 0.25, -3.3, 8.2));
  signGroup.add(makeTube(0.3, 1.6, -2, 8.5));
  signGroup.add(makeTube(0.3, 1.6, -0.5, 8.5));
  signGroup.add(makeTube(1.2, 0.25, -0.7, 9.8));
  signGroup.add(makeTube(1.2, 0.25, -0.7, 8.2));
  signGroup.add(makeTube(0.3, 1.6, 1.2, 8.5));
  signGroup.add(makeTube(0.3, 1.6, 2.5, 8.5));
  signGroup.add(makeTube(1.2, 0.25, 1.8, 8.5));
  signGroup.add(makeTube(0.3, 1.6, 4.2, 8.5));
  signGroup.add(makeTube(0.3, 1.6, 4.9, 8.5));
  signGroup.add(makeTube(1, 0.25, 4.5, 8.5));
  signGroup.add(makeTube(0.3, 1.6, 6.2, 8.5));
  signGroup.add(makeTube(0.3, 1.6, 6.9, 8.5));
  signGroup.add(makeTube(1, 0.25, 6.5, 8.5));
  signGroup.add(makeTube(0.3, 1.6, 8, 8.5));
  signGroup.add(makeTube(0.3, 1.6, 8.7, 8.5));
  signGroup.add(makeTube(1, 1.6, 8.35, 8.5));
  signGroup.add(makeTube(1, 0.25, 8.35, 8.5));
  scene.add(signGroup);

  return { colliders };
}
