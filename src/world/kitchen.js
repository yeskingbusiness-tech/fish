/**
 * Kitchen equipment — detailed stations with proper scale.
 * Counters ~0.9m high, appliances sized for human use.
 */

import * as THREE from 'three';

export function buildKitchen(scene, matSteel, matSteelDark, matRed) {
  const colliders = [];
  const stations = [];

  const kitchenGroup = new THREE.Group();

  // ===== Service counter (between dining and kitchen) =====
  const counterGroup = new THREE.Group();
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 1.4), matSteel);
  counterBase.position.set(0, 1.6, -10);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  counterGroup.add(counterBase);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.3, 1.6), matSteelDark);
  counterTop.position.set(0, 3.35, -10);
  counterTop.castShadow = true;
  counterGroup.add(counterTop);
  scene.add(counterGroup);
  colliders.push({ min: new THREE.Vector3(-5.3, 0, -10.9), max: new THREE.Vector3(5.3, 3.35, -9.1), label: 'serviceCounter' });

  // ===== Prep station =====
  const prepBase = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 2), matSteel);
  prepBase.position.set(-10, 1.5, -24);
  prepBase.castShadow = true;
  prepBase.receiveShadow = true;
  kitchenGroup.add(prepBase);
  const prepTop = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.3, 2.3), matSteelDark);
  prepTop.position.set(-10, 3.1, -24);
  prepTop.castShadow = true;
  kitchenGroup.add(prepTop);
  stations.push({ id: 'prep-1', type: 'prep', x: -10, z: -24, label: 'PREP', color: 0x6366f1 });
  colliders.push({ min: new THREE.Vector3(-13.7, 0, -25.2), max: new THREE.Vector3(-6.3, 3.15, -22.8), label: 'prepStation' });

  // ===== Grill =====
  const grillBase = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 2), matSteel);
  grillBase.position.set(-3, 1.5, -24);
  grillBase.castShadow = true;
  grillBase.receiveShadow = true;
  kitchenGroup.add(grillBase);
  const grillTop = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.3, 2.3), matSteelDark);
  grillTop.position.set(-3, 3.1, -24);
  grillTop.castShadow = true;
  kitchenGroup.add(grillTop);
  const grillGrates = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 1.6), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  grillGrates.position.set(-3, 3.2, -24);
  grillGrates.castShadow = true;
  kitchenGroup.add(grillGrates);
  // Burner controls
  const ctrlPanel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 0.2), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
  ctrlPanel.position.set(-3, 2.6, -24.9);
  kitchenGroup.add(ctrlPanel);
  stations.push({ id: 'grill-1', type: 'grill', x: -3, z: -24, label: 'GRILL', color: 0xef4444 });
  colliders.push({ min: new THREE.Vector3(-5.7, 0, -25.2), max: new THREE.Vector3(-0.3, 3.15, -22.8), label: 'grillStation' });

  // ===== Fryer =====
  const fryerBase = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 2), matSteel);
  fryerBase.position.set(4, 1.5, -24);
  fryerBase.castShadow = true;
  fryerBase.receiveShadow = true;
  kitchenGroup.add(fryerBase);
  const fryerTop = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.3, 2.3), matSteelDark);
  fryerTop.position.set(4, 3.1, -24);
  fryerTop.castShadow = true;
  kitchenGroup.add(fryerTop);
  const fryerBasket = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 1), new THREE.MeshStandardMaterial({ color: 0x444444 }));
  fryerBasket.position.set(4, 3.2, -24);
  fryerBasket.castShadow = true;
  kitchenGroup.add(fryerBasket);
  stations.push({ id: 'fryer-1', type: 'fryer', x: 4, z: -24, label: 'FRYER', color: 0xf59e0b });
  colliders.push({ min: new THREE.Vector3(1.3, 0, -25.2), max: new THREE.Vector3(6.7, 3.15, -22.8), label: 'fryerStation' });

  // ===== Fridge =====
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(3.5, 3.6, 2.2), matSteel);
  fridge.position.set(11, 1.8, -24);
  fridge.castShadow = true;
  fridge.receiveShadow = true;
  kitchenGroup.add(fridge);
  const fridgeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 1.2), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
  fridgeHandle.position.set(11.2, 1.8, -23.9);
  kitchenGroup.add(fridgeHandle);
  colliders.push({ min: new THREE.Vector3(9.2, 0, -25.2), max: new THREE.Vector3(12.8, 3.6, -22.8), label: 'fridge' });

  // ===== Plating station =====
  const plateBase = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 2), matSteel);
  plateBase.position.set(0, 1.5, -17);
  plateBase.castShadow = true;
  plateBase.receiveShadow = true;
  kitchenGroup.add(plateBase);
  const plateTop = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.3, 2.3), matSteelDark);
  plateTop.position.set(0, 3.1, -17);
  plateTop.castShadow = true;
  kitchenGroup.add(plateTop);
  stations.push({ id: 'plate-1', type: 'plate', x: 0, z: -17, label: 'PLATE', color: 0xa78bfa });
  colliders.push({ min: new THREE.Vector3(-3.3, 0, -18.2), max: new THREE.Vector3(3.3, 3.15, -15.8), label: 'plateStation' });

  // ===== Drink station =====
  const drinkBase = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 2), matSteel);
  drinkBase.position.set(-15, 1.5, -24);
  drinkBase.castShadow = true;
  drinkBase.receiveShadow = true;
  kitchenGroup.add(drinkBase);
  const drinkTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.3, 2.3), matSteelDark);
  drinkTop.position.set(-15, 3.1, -24);
  drinkTop.castShadow = true;
  kitchenGroup.add(drinkTop);
  stations.push({ id: 'drink-1', type: 'drink', x: -15, z: -24, label: 'DRINK', color: 0x06b6d4 });
  colliders.push({ min: new THREE.Vector3(-17.2, 0, -25.2), max: new THREE.Vector3(-12.8, 3.15, -22.8), label: 'drinkStation' });

  scene.add(kitchenGroup);

  return { colliders, stations };
}
