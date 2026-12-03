/**
 * Dining area — tables, chairs, booths with proper scale.
 * Tables ~0.75m high, chairs ~0.45m seat height.
 */

import * as THREE from 'three';

export function buildDining(scene, matWood, matTableMat, matLeather, matSteel) {
  const colliders = [];
  const diningGroup = new THREE.Group();

  const tableMat = matTableMat || new THREE.MeshStandardMaterial({ color: 0x4a2a2a, roughness: 0.6 });
  const chairMat = matLeather || new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.7 });

  const tablePositions = [
    [-14, -6], [-14, 0], [-14, 6],
    [-6, -6], [-6, 0], [-6, 6],
    [6, -6], [6, 0], [6, 6],
    [14, -6], [14, 0], [14, 6],
  ];

  tablePositions.forEach(([tx, tz]) => {
    // Table
    const table = new THREE.Group();
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.5, 32), tableMat);
    tableTop.position.set(0, 0.75, 0);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    table.add(tableTop);
    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.45, 16), tableMat);
    tableLeg.position.set(0, 0, 0);
    tableLeg.castShadow = true;
    table.add(tableLeg);
    table.position.set(tx, 0, tz);
    diningGroup.add(table);
    colliders.push({ min: new THREE.Vector3(tx - 1.5, 0, tz - 1.5), max: new THREE.Vector3(tx + 1.5, 0.75, tz + 1.5), label: 'table' });

    // 4 chairs
    const chairOffsets = [[0, 1.7], [0, -1.7], [1.7, 0], [-1.7, 0]];
    chairOffsets.forEach(([cx, cz], i) => {
      const chair = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.6), chairMat);
      seat.position.set(0, 0.45, 0);
      seat.castShadow = true;
      chair.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.12), chairMat);
      back.position.set(0, 0.8, -0.3);
      back.castShadow = true;
      chair.add(back);
      chair.rotation.y = i * Math.PI / 2;
      chair.position.set(cx, 0, cz);
      chair.position.add(new THREE.Vector3(tx, 0, tz));
      diningGroup.add(chair);
      const chairRadius = 0.4;
      colliders.push({
        min: new THREE.Vector3(tx + cx - chairRadius, 0, tz + cz - chairRadius),
        max: new THREE.Vector3(tx + cx + chairRadius, 0.57, tz + cz + chairRadius),
        label: 'chair',
      });
    });
  });
  scene.add(diningGroup);

  // Booths right side
  const boothGroup = new THREE.Group();
  const boothMat = new THREE.MeshStandardMaterial({ color: 0x8b1a1a, roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    const z = -6 + i * 5;
    const boothBack = new THREE.Mesh(new THREE.BoxGeometry(5, 1.4, 0.5), boothMat);
    boothBack.position.set(22, 1.3, z);
    boothBack.castShadow = true;
    boothBack.receiveShadow = true;
    boothGroup.add(boothBack);
    const boothSeat = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 1.4), boothMat);
    boothSeat.position.set(22, 0.6, z - 0.7);
    boothSeat.castShadow = true;
    boothSeat.receiveShadow = true;
    boothGroup.add(boothSeat);
    const boothTable = new THREE.Mesh(new THREE.BoxGeometry(2, 0.4, 1.6), tableMat);
    boothTable.position.set(22, 0.9, z - 1.8);
    boothTable.castShadow = true;
    boothTable.receiveShadow = true;
    boothGroup.add(boothTable);
    colliders.push({ min: new THREE.Vector3(19.3, 0, z - 1.2), max: new THREE.Vector3(24.7, 1.3, z + 0.5), label: 'booth' });
  }
  scene.add(boothGroup);

  return { colliders };
}
