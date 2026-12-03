/**
 * Props — food items, decor, small details that make the kitchen feel lived-in.
 */

import * as THREE from 'three';

export function addFoodProps(scene, matRed, matWood, matSteel) {
  const props = [];

  // Ingredient bins near prep station
  const bins = [
    { x: -13, z: -22, color: 0xef4444, label: 'tomatoes' },
    { x: -11, z: -22, color: 0xfacc15, label: 'cheese' },
    { x: -9, z: -22, color: 0x22c55e, label: 'lettuce' },
  ];
  bins.forEach(({ x, z, color, label }) => {
    const bin = new THREE.Group();
    const binBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4), matWood);
    binBox.position.set(0, 0.3, 0);
    binBox.castShadow = true;
    bin.add(binBox);
    const ingredient = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), new THREE.MeshStandardMaterial({ color }));
    ingredient.position.set(0, 0.55, 0);
    bin.add(ingredient);
    bin.position.set(x, 0, z);
    scene.add(bin);
    props.push({ mesh: bin, type: 'ingredient', label, x, z });
    // No collider for small props - player can walk near
  });

  // Plates on plating station
  const plates = [];
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.3 });
  for (let i = 0; i < 3; i++) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 16), plateMat);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(-1 + i * 0.7, 1.65, -17);
    plate.castShadow = true;
    scene.add(plate);
    plates.push({ mesh: plate, type: 'emptyPlate', x: -1 + i * 0.7, z: -17 });
  }

  // Soda machine at drink station
  const sodaMachine = new THREE.Group();
  const sodaBody = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.6), matSteel);
  sodaBody.position.set(0, 0.6, 0);
  sodaBody.castShadow = true;
  sodaMachine.add(sodaBody);
  const sodaNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
  sodaNozzle.rotation.x = Math.PI / 2;
  sodaNozzle.position.set(0, 1.2, 0.3);
  sodaMachine.add(sodaNozzle);
  sodaMachine.position.set(-15, 0, -24);
  scene.add(sodaMachine);
  props.push({ mesh: sodaMachine, type: 'sodaMachine', x: -15, z: -24 });

  return { props, plates };
}
