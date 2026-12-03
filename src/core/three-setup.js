/**
 * Three.js setup — scene, camera, renderer, lighting.
 * Bright, warm diner lighting. No fog swallowing the world.
 */

import * as THREE from 'three';

export function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x00ff00);
  // Light fog for distant falloff only
  scene.fog = new THREE.FogExp2(0x2a1f3d, 0.008);
  return scene;
}

export function createCamera() {
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
  // Normal human eye level
  camera.position.set(0, 1.7, 2);
  return camera;
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  console.log('RENDERER CREATED:', !!renderer, 'canvas size:', canvas.width, 'x', canvas.height, 'context:', !!renderer.getContext());
  return renderer;
}

export function addLighting(scene) {
  // Bright ambient so nothing disappears into shadow
  const ambient = new THREE.AmbientLight(0xffffff, 0.85);
  scene.add(ambient);

  // Main overhead directional light
  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(10, 30, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 100;
  sun.shadow.camera.left = -50;
  sun.shadow.camera.right = 50;
  sun.shadow.camera.top = 50;
  sun.shadow.camera.bottom = -50;
  scene.add(sun);

  // Warm fill lights for diner atmosphere
  const fillPink = new THREE.PointLight(0xff2e63, 1.2, 35);
  fillPink.position.set(-14, 7, -8);
  scene.add(fillPink);

  const fillPurple = new THREE.PointLight(0x6366f1, 1.0, 35);
  fillPurple.position.set(14, 6, -8);
  scene.add(fillPurple);

  const fillWarm = new THREE.PointLight(0xfff0d0, 0.9, 30);
  fillWarm.position.set(0, 7, 8);
  scene.add(fillWarm);

  // Neon sign glow
  const neon = new THREE.PointLight(0xff2e63, 2.0, 40);
  neon.position.set(0, 8.5, -29.5);
  scene.add(neon);

  return { ambient, sun, fillPink, fillPurple, fillWarm, neon };
}

export function addOverheadLights(scene) {
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff0d0, emissive: 0xfff0d0, emissiveIntensity: 3, roughness: 0.1,
  });
  const lightGeo = new THREE.BoxGeometry(0.6, 0.3, 0.6);
  const positions = [
    [-12, 0, -10], [-6, 0, -10], [0, 0, -10], [6, 0, -10], [12, 0, -10],
    [-12, 0, 0], [-6, 0, 0], [0, 0, 0], [6, 0, 0], [12, 0, 0],
    [-12, 0, 10], [-6, 0, 10], [0, 0, 10], [6, 0, 10], [12, 0, 10],
  ];
  positions.forEach(([x, y, z]) => {
    const fixture = new THREE.Mesh(lightGeo, lightMat);
    fixture.position.set(x, 10.7, z);
    fixture.castShadow = true;
    scene.add(fixture);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xfff0d0, emissiveIntensity: 5 })
    );
    bulb.position.set(x, 11.0, z);
    scene.add(bulb);

    const pl = new THREE.PointLight(0xfff0d0, 0.8, 12);
    pl.position.copy(fixture.position);
    scene.add(pl);
  });
}

export function onWindowResize(camera, renderer) {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
