/**
 * Dead Hungry — First-person 3D Renderer (Three.js)
 * You see through the player's eyes. Crosshair + held item at bottom.
 */

import * as THREE from 'three';
import { RECIPES } from './game.js';

const GRID = 4;

export class Renderer {
  constructor(canvas, game) {
    this.game = game;
    this.canvas = canvas;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x141024);
    this.scene.fog = new THREE.Fog(0x141024, 40, 120);

    // Camera (first-person)
    this.camera = new THREE.PerspectiveCamera(75, 1, 0.1, 200);
    this.camera.position.set(0, 1.6, 6);
    game.setCamera(this.camera);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Lights — bright kitchen lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.2);
    this.scene.add(ambient);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1.5);
    mainLight.position.set(10, 30, 10);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.near = 0.5;
    mainLight.shadow.camera.far = 100;
    mainLight.shadow.camera.left = -50;
    mainLight.shadow.camera.right = 50;
    mainLight.shadow.camera.top = 50;
    mainLight.shadow.camera.bottom = -50;
    this.scene.add(mainLight);

    // Overhead kitchen lights
    const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xfff0d0, emissiveIntensity: 4, roughness: 0.1 });
    const lightGeo = new THREE.BoxGeometry(1.5, 0.3, 1.5);
    for (let z = -8; z <= 8; z += 8) {
      for (let x = -14; x <= 14; x += 14) {
        const light = new THREE.Mesh(lightGeo, lightMat);
        light.position.set(x, 11.85, z);
        light.castShadow = true;
        scene.add(light);
      }
    }

    const fillLight = new THREE.PointLight(0xff2e63, 2.0, 50);
    fillLight.position.set(-12, 8, -8);
    this.scene.add(fillLight);

    const fillLight2 = new THREE.PointLight(0x6366f1, 2.0, 50);
    fillLight2.position.set(12, 6, -8);
    this.scene.add(fillLight2);

    // Materials — brighter
    this.matFloorDark = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.4 });
    this.matFloorLight = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.4 });
    this.matWall = new THREE.MeshStandardMaterial({ color: 0x5a4a7a, roughness: 0.5 });
    this.matCounter = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.4 });
    this.matCounterTop = new THREE.MeshStandardMaterial({ color: 0xff2e63, roughness: 0.2 });
    this.matStation = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: 0.4 });
    this.matGhost = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    this.matPlate = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.3 });
    this.matGlow = new THREE.MeshStandardMaterial({
      color: 0xa78bfa, emissive: 0xa78bfa, emissiveIntensity: 3, roughness: 0.1,
    });

    this.buildKitchen();

    this.meshes = {
      stations: new Map(),
      ghosts: new Map(),
      plates: new Map(),
    };

    // Held item mesh (rendered separately, parented to camera)
    this.heldItemMesh = null;

    window.addEventListener('resize', () => this.onResize());
  }

  buildKitchen() {
    const scene = this.scene;

    // Floor
    const tileW = GRID;
    const cols = 10;
    const rows = 6;
    const floorGroup = new THREE.Group();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - cols / 2) * tileW + tileW / 2;
        const z = (r - rows / 2) * tileW + tileW / 2;
        const mat = (r + c) % 2 === 0 ? this.matFloorDark : this.matFloorLight;
        const geo = new THREE.BoxGeometry(tileW - 0.15, 0.2, tileW - 0.15);
        const tile = new THREE.Mesh(geo, mat);
        tile.position.set(x, 0.1, z);
        tile.receiveShadow = true;
        floorGroup.add(tile);
      }
    }
    scene.add(floorGroup);

    // Back wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(80, 12, 1), this.matWall);
    backWall.position.set(0, 6, -16);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(80, 1.5, 1.1), this.matCounterTop);
    stripe.position.set(0, 12.7, -15.5);
    scene.add(stripe);

    // Side walls
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1, 12, 50), this.matWall);
    leftWall.position.set(-40, 6, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1, 12, 50), this.matWall);
    rightWall.position.set(40, 6, 0);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // Back counter
    const counter = new THREE.Mesh(new THREE.BoxGeometry(74, 2, 4), this.matCounter);
    counter.position.set(0, 1, -14);
    counter.receiveShadow = true;
    counter.castShadow = true;
    scene.add(counter);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(76, 0.7, 4.4), this.matCounterTop);
    counterTop.position.set(0, 2.1, -14);
    counterTop.receiveShadow = true;
    counterTop.castShadow = true;
    scene.add(counterTop);

    // Service counter (right side)
    const serviceCounter = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 16), this.matCounter);
    serviceCounter.position.set(22, 1, -2);
    serviceCounter.receiveShadow = true;
    serviceCounter.castShadow = true;
    scene.add(serviceCounter);

    const serviceTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 16.4), this.matCounterTop);
    serviceTop.position.set(22, 2.1, -2);
    serviceTop.receiveShadow = true;
    serviceTop.castShadow = true;
    scene.add(serviceTop);

    // Ceiling lights
    const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xfff0d0, emissiveIntensity: 3, roughness: 0.1 });
    const lightGeo = new THREE.BoxGeometry(1.5, 0.3, 1.5);
    for (let z = -8; z <= 8; z += 8) {
      for (let x = -14; x <= 14; x += 14) {
        const light = new THREE.Mesh(lightGeo, lightMat);
        light.position.set(x, 11.85, z);
        light.castShadow = true;
        scene.add(light);
      }
    }

    // Exhaust hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(12, 1.5, 3), this.matStation);
    hood.position.set(0, 9, -12);
    hood.castShadow = true;
    scene.add(hood);

    // Neon sign
    this.addSign();
  }

  addSign() {
    const signGroup = new THREE.Group();
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xff2e63, emissive: 0xff2e63, emissiveIntensity: 4, roughness: 0.1,
    });
    const backMat = new THREE.MeshStandardMaterial({ color: 0x000000 });

    const signBack = new THREE.Mesh(new THREE.BoxGeometry(16, 3.5, 0.4), backMat);
    signBack.position.set(0, 10.2, -15.6);
    signGroup.add(signBack);

    const makeRect = (w, h, x, y) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), tubeMat);
      m.position.set(x, y, -15.4);
      return m;
    };

    // D E A D   H U N G R Y
    signGroup.add(makeRect(0.4, 2, -4, 10.2));
    signGroup.add(makeRect(1.6, 0.35, -3.2, 11.2));
    signGroup.add(makeRect(1.6, 0.35, -3.2, 9.2));

    signGroup.add(makeRect(0.4, 2, -2, 10.2));
    signGroup.add(makeRect(1.2, 0.35, -1.4, 11.2));
    signGroup.add(makeRect(1.2, 0.35, -1.4, 10.2));
    signGroup.add(makeRect(1.2, 0.35, -1.4, 9.2));

    signGroup.add(makeRect(0.35, 2, 0, 10.2));
    signGroup.add(makeRect(0.35, 2, 0.7, 10.2));
    signGroup.add(makeRect(0.9, 0.35, 0.35, 10.2));

    signGroup.add(makeRect(0.4, 2, 1.6, 10.2));
    signGroup.add(makeRect(1.6, 0.35, 2.4, 11.2));
    signGroup.add(makeRect(1.6, 0.35, 2.4, 9.2));

    signGroup.add(makeRect(0.35, 2, 4.2, 10.2));
    signGroup.add(makeRect(0.35, 2, 4.9, 10.2));
    signGroup.add(makeRect(0.9, 0.35, 4.55, 10.2));

    signGroup.add(makeRect(0.35, 2, 6.2, 10.2));
    signGroup.add(makeRect(0.35, 2, 6.9, 10.2));
    signGroup.add(makeRect(0.9, 0.35, 6.55, 9.2));

    signGroup.add(makeRect(0.35, 2, 7.8, 10.2));
    signGroup.add(makeRect(0.35, 2, 8.5, 10.2));
    signGroup.add(makeRect(0.9, 2, 8.15, 10.2));
    signGroup.add(makeRect(0.9, 0.05, 8.15, 10.2));

    this.scene.add(signGroup);
  }

  /* ---------- Entities ---------- */

  createStationMesh(station) {
    const group = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 2.6), this.matStation);
    base.position.y = 0.8;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const topColor = new THREE.Color(station.color);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 2.2),
      new THREE.MeshStandardMaterial({ color: topColor, emissive: topColor, emissiveIntensity: 0.5 }));
    top.position.y = 1.75;
    top.castShadow = true;
    group.add(top);

    const front = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 0.3), new THREE.MeshStandardMaterial({ color: 0x111111 }));
    front.position.set(0, 1.55, 1.25);
    group.add(front);

    const knobMat = new THREE.MeshStandardMaterial({ color: 0xfff0d0 });
    [-0.5, 0.5].forEach((dx) => {
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), knobMat);
      k.position.set(dx, 1.2, 1.4);
      group.add(k);
    });

    group.position.copy(station.position);
    group.position.y = 0;
    this.scene.add(group);
    station.mesh = group;
    this.meshes.stations.set(station.id, group);

    const progGeo = new THREE.BoxGeometry(1.6, 0.1, 0.1);
    const progMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
    const progress = new THREE.Mesh(progGeo, progMat);
    progress.position.set(0, 2.4, 0);
    progress.visible = false;
    group.add(progress);
    station.progressMesh = progress;

    return group;
  }

  createGhostMesh(ghost) {
    const group = new THREE.Group();
    const color = ghost.def.color;

    const sheet = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color, roughness: 0.3 }));
    dome.position.y = 0.6;
    sheet.add(dome);
    const drape = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.4, 8),
      new THREE.MeshStandardMaterial({ color, roughness: 0.3 }));
    drape.rotation.x = Math.PI;
    drape.position.y = -0.1;
    sheet.add(drape);

    sheet.position.y = 1.0;
    group.add(sheet);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), eyeMat);
    eyeL.position.set(-0.35, 0.5, 0.95);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), eyeMat);
    eyeR.position.set(0.35, 0.5, 0.95);
    sheet.add(eyeL, eyeR);

    group.position.copy(ghost.position);
    group.position.y = 1.0;
    this.scene.add(group);
    ghost.mesh = group;
    this.meshes.ghosts.set(ghost.id, group);

    // Patience bar above ghost
    const barBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.1), new THREE.MeshStandardMaterial({ color: 0x333333 }));
    barBack.position.set(0, 2.6, 0);
    group.add(barBack);
    const barFill = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.11), new THREE.MeshStandardMaterial({ color: 0x4ade80 }));
    barFill.position.set(0, 2.6, 0.06);
    group.add(barFill);
    ghost.patienceBar = { back: barBack, fill: barFill };

    return group;
  }

  createPlateMesh(plate) {
    const recipe = RECIPES[plate.recipeId];
    const color = recipe ? recipe.color : 0xffffff;
    const group = new THREE.Group();

    const plateMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.18, 16), this.matPlate);
    plateMesh.rotation.x = Math.PI / 2;
    plateMesh.position.y = 0.3;
    plateMesh.castShadow = true;
    group.add(plateMesh);

    let food;
    if (recipe) {
      if (plate.recipeId === 'burger') {
        food = new THREE.Group();
        food.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 16),
          new THREE.MeshStandardMaterial({ color: 0xd4a373 })));
        const cheese = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.08, 16),
          new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        cheese.position.y = 0.22;
        food.add(cheese);
        const patty = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.22, 16),
          new THREE.MeshStandardMaterial({ color: 0x5d4037 }));
        patty.position.y = 0.1;
        food.add(patty);
        const bunBot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 16),
          new THREE.MeshStandardMaterial({ color: 0xd4a373 }));
        bunBot.position.y = -0.22;
        food.add(bunBot);
        const bunTop = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 16),
          new THREE.MeshStandardMaterial({ color: 0xd4a373 }));
        bunTop.position.y = 0.35;
        food.add(bunTop);
      } else if (plate.recipeId === 'pizza') {
        food = new THREE.Group();
        food.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 16),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b })));
        const crust = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.6, 16),
          new THREE.MeshStandardMaterial({ color: 0xd97706 }));
        crust.rotation.x = Math.PI / 2;
        crust.position.y = 0.07;
        food.add(crust);
      } else if (plate.recipeId === 'soda') {
        food = new THREE.Group();
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.6, 12),
          new THREE.MeshStandardMaterial({ color: 0xff6b6b }));
        cup.position.y = 0.3;
        food.add(cup);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 12),
          new THREE.MeshStandardMaterial({ color: 0xffffff }));
        lid.position.y = 0.63;
        food.add(lid);
        const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8),
          new THREE.MeshStandardMaterial({ color: 0xff2e63 }));
        straw.position.set(0.08, 0.9, 0);
        straw.rotation.z = 0.2;
        food.add(straw);
      } else if (plate.recipeId === 'elixir') {
        food = new THREE.Group();
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 12),
          new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
        cup.position.y = 0.28;
        food.add(cup);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), this.matGlow);
        glow.position.y = 0.55;
        food.add(glow);
      } else if (plate.recipeId === 'dessert') {
        food = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 12),
          new THREE.MeshStandardMaterial({ color: 0x2d1b1b }));
        base.position.y = 0.18;
        food.add(base);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), this.matGlow);
        glow.position.y = 0.52;
        food.add(glow);
      }
    }
    if (food) {
      food.position.y = 0.4;
      group.add(food);
    }

    group.position.copy(plate.position);
    group.position.y = 0;
    this.scene.add(group);
    plate.mesh = group;
    this.meshes.plates.set(plate.id, group);
    return group;
  }

  /* ---------- HUD elements (DOM overlay) ---------- */

  ensureCrosshair() {
    let ch = document.getElementById('crosshair');
    if (!ch) {
      ch = document.createElement('div');
      ch.id = 'crosshair';
      ch.style.position = 'absolute';
      ch.style.top = '50%';
      ch.style.left = '50%';
      ch.style.width = '14px';
      ch.style.height = '14px';
      ch.style.border = '2px solid #ff2e63';
      ch.style.borderRadius = '50%';
      ch.style.transform = 'translate(-50%, -50%)';
      ch.style.pointerEvents = 'none';
      ch.style.zIndex = '100';
      document.getElementById('game-container').appendChild(ch);
    }

    let held = document.getElementById('heldItem');
    if (!held) {
      held = document.createElement('div');
      held.id = 'heldItem';
      held.style.position = 'absolute';
      held.style.bottom = '10%';
      held.style.left = '50%';
      held.style.transform = 'translateX(-50%)';
      held.style.color = '#fff';
      held.style.fontFamily = 'Courier New, monospace';
      held.style.fontSize = '16px';
      held.style.background = 'rgba(0,0,0,0.6)';
      held.style.padding = '8px 14px';
      held.style.borderRadius = '6px';
      held.style.border = '1px solid #ff2e63';
      held.style.display = 'none';
      held.style.pointerEvents = 'none';
      document.getElementById('game-container').appendChild(held);
    }
  }

  /* ---------- Update / Render ---------- */

  onResize() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  spawnEntities() {
    this.game.stations.forEach((s) => {
      if (!s.mesh) this.createStationMesh(s);
    });
    this.game.ghosts.forEach((g) => {
      if (!g.mesh) this.createGhostMesh(g);
    });
    this.game.plates.forEach((p) => {
      if (!p.mesh) this.createPlateMesh(p);
    });
  }

  update(dt) {
    this.spawnEntities();
    this.ensureCrosshair();

    // Camera follows game player position/rotation
    const game = this.game;
    if (game.camera) {
      this.camera.position.copy(game.playerPosition);
      this.camera.rotation.set(game.playerPitch, game.playerYaw, 0);
    }

    // Update station meshes
    game.stations.forEach((s) => {
      if (!s.mesh) return;
      s.mesh.position.lerp(s.position, Math.min(1, dt * 10));
      s.mesh.position.y = 0;
      const top = s.mesh.children[1];
      if (top) {
        if (s.state === 'ready') top.material.color.setHex(0x4ade80);
        else if (s.state === 'active') top.material.color.setHex(0xfff0d0);
        else if (s.state === 'dirty') top.material.color.setHex(0x555555);
        else top.material.color.setHex(s.color);
      }
      if (s.progressMesh) {
        if (s.state === 'active') {
          s.progressMesh.visible = true;
          s.progressMesh.scale.x = s.progress / Math.max(0.001, s.requiredTime);
          s.progressMesh.position.y = 2.4;
        } else {
          s.progressMesh.visible = false;
        }
      }
    });

    // Update ghost meshes
    game.ghosts.forEach((g) => {
      if (!g.mesh) return;
      g.mesh.position.lerp(g.position, Math.min(1, dt * 8));
      g.mesh.position.y = 1.0 + Math.sin(g.bob) * 0.25;
      g.mesh.rotation.y += dt * 0.5;
      if (g.patienceBar) {
        const pct = g.order ? g.order.patienceRemaining / g.order.maxPatience : 1;
        g.patienceBar.fill.scale.x = Math.max(0, pct);
        g.patienceBar.fill.position.x = -0.9 * (1 - pct);
        const color = pct > 0.5 ? 0x4ade80 : pct > 0.25 ? 0xfacc15 : 0xef4444;
        g.patienceBar.fill.material.color.setHex(color);
      }
      g.mesh.traverse((c) => {
        if (c.isMesh && c.material && c.material.color) {
          c.material.color.setHex(g.def.color);
        }
      });
    });

    // Update plate meshes
    game.plates.forEach((p) => {
      if (!p.mesh) return;
      p.mesh.position.lerp(p.position, Math.min(1, dt * 8));
      p.mesh.position.y = 0;
      p.mesh.rotation.y += dt * 1;
    });

    // Held item in hand (bottom-right of screen, parented to camera)
    this.updateHeldItem(game);
  }

  updateHeldItem(game) {
    const holding = game.holding;
    // Remove old held mesh
    if (this.heldItemMesh) {
      this.camera.remove(this.heldItemMesh);
      this.heldItemMesh = null;
    }
    if (!holding) return;

    const recipe = RECIPES[holding.recipeId];
    const color = recipe ? recipe.color : 0xffffff;
    const group = new THREE.Group();

    if (holding.type === 'ingredient') {
      const geo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
      const mat = new THREE.MeshStandardMaterial({ color: 0xfbbf24 });
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      group.add(m);
    } else if (holding.type === 'plate') {
      const plateGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 16);
      const plateMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb });
      const plate = new THREE.Mesh(plateGeo, plateMat);
      plate.rotation.x = Math.PI / 2;
      plate.position.y = 0.05;
      group.add(plate);

      if (recipe) {
        let food;
        if (holding.recipeId === 'burger') {
          food = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.45, 16),
            new THREE.MeshStandardMaterial({ color: 0x8b4513 }));
        } else if (holding.recipeId === 'pizza') {
          food = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 16),
            new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
        } else if (holding.recipeId === 'soda') {
          food = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 12),
            new THREE.MeshStandardMaterial({ color: 0xff6b6b }));
        } else if (holding.recipeId === 'elixir') {
          food = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), this.matGlow);
        } else if (holding.recipeId === 'dessert') {
          food = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12),
            new THREE.MeshStandardMaterial({ color: 0x2d1b1b }));
        } else {
          food = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8),
            new THREE.MeshStandardMaterial({ color }));
        }
        food.position.y = 0.25;
        group.add(food);
      }
    } else if (holding.type === 'cooked' || holding.type === 'cooking') {
      const geo = new THREE.SphereGeometry(0.35, 10, 10);
      const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 });
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      group.add(m);
    }

    // Position in hand (bottom-right)
    group.position.set(0.4, -0.5, -0.6);
    group.rotation.set(0.2, 0.2, 0);
    group.castShadow = true;
    this.camera.add(group);
    this.heldItemMesh = group;
  }

  render(dt) {
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
    window.removeEventListener('resize', () => this.onResize());
  }
}
