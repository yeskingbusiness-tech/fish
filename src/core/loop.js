/**
 * Main game loop — ties together scene, input, world, game state, rendering.
 */

import * as THREE from 'three';
import { createScene, createCamera, createRenderer, addLighting, addOverheadLights, onWindowResize } from './three-setup.js';
import { Collider, PLAYER_RADIUS, PLAYER_HEIGHT } from './collision.js';
import { Input } from './input.js';
import { buildBuilding } from '../world/building.js';
import { buildKitchen } from '../world/kitchen.js';
import { buildDining } from '../world/dining.js';
import { addFoodProps } from '../world/props.js';
import { GameState } from '../game/state.js';
import { Interaction } from '../game/interaction.js';
import { Hud } from '../ui/hud.js';
import { RECIPES, GHOST_DEFS } from '../game/recipes.js';
import { Ghost } from '../game/ghosts.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = createScene();
    this.camera = createCamera();
    this.renderer = createRenderer(canvas);
    addLighting(this.scene);
    addOverheadLights(this.scene);

    // Materials
    this.matWall = new THREE.MeshStandardMaterial({ color: 0x3a2e5a, roughness: 0.8, side: THREE.DoubleSide });
    this.matWallTrim = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.3 });
    this.matFloorTile = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    this.matFloorTileDark = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.5 });
    this.matWood = new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.8 });
    this.matLeather = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.7 });
    this.matSteel = new THREE.MeshStandardMaterial({ color: 0x7f8c8d, metalness: 0.8, roughness: 0.2 });
    this.matSteelDark = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.6, roughness: 0.4 });
    this.matGlass = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.1, transparent: true, opacity: 0.55 });
    this.matNeon = new THREE.MeshStandardMaterial({ color: 0xff2e63, emissive: 0xff2e63, emissiveIntensity: 6, roughness: 0.1 });
    this.matRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 });
    this.matDoor = new THREE.MeshStandardMaterial({ color: 0x2d1b1b, roughness: 0.7 });

    // Systems
    this.collider = new Collider();
    this.input = new Input(canvas, () => this.interact());
    this.gameState = new GameState(this);
    this.interaction = new Interaction(this);
    this.hud = new Hud();

    // Game data
    this.RECIPES = RECIPES;
    this.GHOST_DEFS = GHOST_DEFS;
    this.stations = [];
    this.ghosts = [];
    this.orders = [];
    this.plates = [];
    this.holding = null;
    this.nextIds = { order: 1, ghost: 1, plate: 1 };

    // State string
    this.stateStr = 'MENU';
    this.lastTime = 0;

    // Bind
    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  start() {
    this.buildWorld();
    // Bright test cube right in front of camera — if this doesn't show,
    // there's a fundamental renderer/camera/scene problem
    const testGeo = new THREE.BoxGeometry(1, 1, 1);
    const testMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    this.testCube = new THREE.Mesh(testGeo, testMat);
    this.testCube.position.set(0, 1.7, -2);
    this.scene.add(this.testCube);
    this._animate(0);
  }

  buildWorld() {
    // Build structure
    const { colliders: buildingColliders } = buildBuilding(
      this.scene, this.matWall, this.matWallTrim,
      this.matFloorTile, this.matFloorTileDark, this.matWood, this.matGlass
    );
    buildingColliders.forEach(c => this.collider.addBox(
      c.min.x, c.min.y, c.min.z, c.max.x, c.max.y, c.max.z, c.label
    ));

    // Build kitchen
    const { colliders: kitchenColliders, stations } = buildKitchen(
      this.scene, this.matSteel, this.matSteelDark, this.matRed
    );
    kitchenColliders.forEach(c => this.collider.addBox(
      c.min.x, c.min.y, c.min.z, c.max.x, c.max.y, c.max.z, c.label
    ));
    this.stations = stations;

    // Build dining
    const { colliders: diningColliders } = buildDining(
      this.scene, this.matWood, null, null, null
    );
    diningColliders.forEach(c => this.collider.addBox(
      c.min.x, c.min.y, c.min.z, c.max.x, c.max.y, c.max.z, c.label
    ));

    // Food props
    const { props, plates } = addFoodProps(
      this.scene, this.matRed, this.matWood, this.matSteel
    );
    this.plates = plates;

    // Start game
    this.gameState.startShift();
    this.stateStr = 'PLAYING';
    this.updateHud();
  }

  interact() {
    this.interaction.interact();
  }

  updateHud() {
    this.hud.update(this);
  }

  _animate(t) {
    try {
      const dt = (t - this.lastTime) / 1000;
      this.lastTime = t;

      if (this.stateStr === 'PLAYING' || this.stateStr === 'BETWEEN_WAVES') {
      // Movement
      const move = this.input.getMovement(dt);
      let nx = this.camera.position.x + move.dx;
      let nz = this.camera.position.z + move.dz;

      // Collision - player is cylinder at eye level y=PLAYER_HEIGHT, feet at y=0
      const resolved = this.collider.resolve(nx, nz, this.camera.position.x, this.camera.position.z, PLAYER_RADIUS);
      this.camera.position.set(resolved.x, PLAYER_HEIGHT, resolved.z);

      // Look
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.input.getYaw();
      this.camera.rotation.x = this.input.getPitch();
      this.camera.rotation.z = 0;

      // Update game state
      this.gameState.update(dt);

      // Update ghost meshes
      this.ghosts.forEach(g => {
        g.update(dt);
        if (g.mesh) {
          g.mesh.position.set(g.x, 1.0 + Math.sin(g.bob) * 0.25, g.z);
          g.mesh.rotation.y += dt * 0.5;
        }
      });

      // Create meshes for new ghosts
      this.ghosts.forEach(g => {
        if (!g.mesh) {
          const mesh = g.createMesh();
          this.scene.add(mesh);
        }
      });

      // Remove meshes for served ghosts
      this.ghosts = this.ghosts.filter(g => {
        if (g.served && g.mesh) {
          this.scene.remove(g.mesh);
          g.mesh = null;
          return false;
        }
        return true;
      });

      // Update station visuals
      this.stations.forEach(s => {
        if (s.mesh) {
          const top = s.mesh.children[1];
          if (top) {
            if (s.state === 'ready') top.material.color.setHex(0x4ade80);
            else if (s.state === 'active') top.material.color.setHex(0xfff0d0);
            else if (s.state === 'dirty') top.material.color.setHex(0x555555);
            else top.material.color.setHex(s.color);
          }
        }
      });
    }

    console.log('RENDER FRAME', (this.renderer.info.render.frame || 0));
    this.renderer.render(this.scene, this.camera);

    const hintEl = document.getElementById('lockHint');
    if (this.stateStr === 'PLAYING' && !this.input.isLocked()) {
      hintEl.style.display = 'block';
    } else {
      hintEl.style.display = 'none';
    }

    requestAnimationFrame(t => this._animate(t));
    } catch (e) {
      console.error('GAME LOOP ERROR:', e);
      const errEl = document.getElementById('errorOverlay');
      if (errEl) {
        errEl.textContent = 'Game error: ' + (e.message || String(e));
        errEl.style.display = 'block';
      }
      requestAnimationFrame(t => this._animate(t));
    }
  }

  _onResize() {
    onWindowResize(this.camera, this.renderer);
  }
}
