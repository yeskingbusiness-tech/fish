/**
 * Dead Hungry — First-person 3D Game Logic
 * You are inside the kitchen. Move with WASD, look with mouse, interact with E.
 */

import * as THREE from 'three';

export const GAME_STATE = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  BETWEEN_WAVES: 'BETWEEN_WAVES',
  GAME_OVER: 'GAME_OVER',
};

export const STATION_TYPE = {
  PREP: 'prep',
  GRILL: 'grill',
  FRYER: 'fryer',
  DRINK: 'drink',
  PLATE: 'plate',
};

export const CONSTRAINT = {
  NO_BLOCKING: 'no_blocking',
  INGREDIENT_ORDER: 'ingredient_order',
  EXTRA_SPICY: 'extra_spicy',
  FAST_DECAY: 'fast_decay',
  SILENT_ORDER: 'silent_order',
  DOUBLE_PORTION: 'double_portion',
};

// ---------- Recipes ----------
export const RECIPES = {
  burger: { id: 'burger', name: 'Late-Night Burger', color: 0xef4444, label: 'BURGER',
    stations: [STATION_TYPE.PREP, STATION_TYPE.GRILL, STATION_TYPE.PLATE],
    cookTime: 8, basePrice: 12,
    compatible: ['no_blocking', 'extra_spicy', 'fast_decay', 'silent_order', 'double_portion'] },
  pizza: { id: 'pizza', name: 'Spectral Slice', color: 0xf59e0b, label: 'PIZZA',
    stations: [STATION_TYPE.PREP, STATION_TYPE.GRILL, STATION_TYPE.PLATE],
    cookTime: 10, basePrice: 14,
    compatible: ['no_blocking', 'ingredient_order', 'fast_decay', 'double_portion'] },
  soda: { id: 'soda', name: 'Phantom Fizz', color: 0x06b6d4, label: 'SODA',
    stations: [STATION_TYPE.DRINK, STATION_TYPE.PLATE],
    cookTime: 4, basePrice: 6,
    compatible: ['no_blocking', 'silent_order', 'double_portion'] },
  elixir: { id: 'elixir', name: 'Glowing Elixir', color: 0xa78bfa, label: 'ELIXIR',
    stations: [STATION_TYPE.PREP, STATION_TYPE.DRINK, STATION_TYPE.PLATE],
    cookTime: 6, basePrice: 10,
    compatible: ['ingredient_order', 'fast_decay'] },
  dessert: { id: 'dessert', name: 'Midnight Soufflé', color: 0xfacc15, label: 'SOUFFLÉ',
    stations: [STATION_TYPE.PREP, STATION_TYPE.GRILL, STATION_TYPE.PLATE],
    cookTime: 9, basePrice: 16,
    compatible: ['ingredient_order', 'double_portion'] },
};

// ---------- Ghosts ----------
export const GHOSTS = [
  { id: 'ghost', name: 'The Floater', type: 'ghost', color: 0xffffff,
    constraint: CONSTRAINT.NO_BLOCKING, basePatience: 100, preferred: ['burger', 'soda'] },
  { id: 'witch', name: 'Madame Crust', type: 'witch', color: 0xa78bfa,
    constraint: CONSTRAINT.INGREDIENT_ORDER, basePatience: 110, preferred: ['pizza', 'elixir'] },
  { id: 'demon', name: 'Ember', type: 'demon', color: 0xef4444,
    constraint: CONSTRAINT.EXTRA_SPICY, basePatience: 80, preferred: ['burger', 'pizza'] },
  { id: 'mummy', name: 'Wrapstar', type: 'mummy', color: 0xfacc15,
    constraint: CONSTRAINT.FAST_DECAY, basePatience: 60, preferred: ['elixir', 'dessert'] },
];

const GRID = 4;
const STATION_BLUEPRINTS = [
  { id: 'prep-1', type: STATION_TYPE.PREP, gx: 1, gy: 1, label: 'PREP', color: 0x6366f1 },
  { id: 'grill-1', type: STATION_TYPE.GRILL, gx: 4, gy: 1, label: 'GRILL', color: 0xef4444 },
  { id: 'fryer-1', type: STATION_TYPE.FRYER, gx: 7, gy: 1, label: 'FRYER', color: 0xf59e0b },
  { id: 'drink-1', type: STATION_TYPE.DRINK, gx: 1, gy: 4, label: 'DRINK', color: 0x06b6d4 },
  { id: 'plate-1', type: STATION_TYPE.PLATE, gx: 7, gy: 4, label: 'PLATE', color: 0xa78bfa },
];

const WAVE_POSITIONS = [
  [{ gx: 1, gy: 1 }, { gx: 4, gy: 1 }, { gx: 7, gy: 1 }, { gx: 1, gy: 4 }, { gx: 7, gy: 4 }],
  [{ gx: 7, gy: 1 }, { gx: 1, gy: 1 }, { gx: 4, gy: 4 }, { gx: 7, gy: 4 }, { gx: 1, gy: 4 }],
  [{ gx: 4, gy: 4 }, { gx: 7, gy: 4 }, { gx: 1, gy: 1 }, { gx: 4, gy: 1 }, { gx: 7, gy: 1 }],
];

const TRANSFORM_NAMES = {
  rotate: 'KITCHEN ROTATES',
  swap: 'ZONES SWAP',
  split: 'KITCHEN SPLITS',
};

// ---------- Entities ----------

export class Ghost {
  constructor(id, def, order, x, z) {
    this.id = id;
    this.def = def;
    this.order = order;
    this.position = new THREE.Vector3(x, 0, z);
    this.bob = 0;
    this.served = false;
    this.mesh = null;
    this.patienceBar = null;
  }
}

export class Station {
  constructor(id, type, x, z, color, label) {
    this.id = id;
    this.type = type;
    this.position = new THREE.Vector3(x, 0, z);
    this.color = color;
    this.label = label;
    this.state = 'idle';
    this.progress = 0;
    this.requiredTime = 0;
    this.currentOrderId = null;
    this.mesh = null;
    this.progressMesh = null;
  }
}

export class Plate {
  constructor(id, recipeId, x, z) {
    this.id = id;
    this.recipeId = recipeId;
    this.position = new THREE.Vector3(x, 0, z);
    this.mesh = null;
  }
}

// ---------- Game ----------

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.state = GAME_STATE.MENU;

    // Camera (first-person eyes)
    this.camera = null;
    this.playerPosition = new THREE.Vector3(0, 1.6, 6); // eye level
    this.playerYaw = 0;
    this.playerPitch = 0;

    this.stations = [];
    this.ghosts = [];
    this.orders = [];
    this.plates = [];

    this.layoutWave = 1;
    this.waveTimer = 0;
    this.waveDuration = 90;
    this.betweenWaveTimer = 0;
    this.spawnTimer = 0;
    this.spawnInterval = 7;
    this.difficulty = 1;
    this.totalTips = 0;
    this.servedCount = 0;
    this.failedCount = 0;
    this.nextIds = { order: 1, ghost: 1, plate: 1 };

    this.isRotating = false;
    this.rotateProgress = 0;
    this.rotateDuration = 1.5;
    this.rotateStart = {};
    this.rotateTarget = {};

    this.waveBannerTimer = 0;
    this.waveBannerDuration = 3;

    this.holding = null; // what the player is carrying

    // Raycaster for interaction
    this.raycaster = new THREE.Raycaster();
    this.center = new THREE.Vector2(0, 0);
  }

  setCamera(camera) {
    this.camera = camera;
    this.camera.position.copy(this.playerPosition);
  }

  /* ---------- Setup ---------- */

  startShift() {
    this.stations = [];
    this.ghosts = [];
    this.orders = [];
    this.plates = [];
    this.nextIds = { order: 1, ghost: 1, plate: 1 };
    this.totalTips = 0;
    this.servedCount = 0;
    this.failedCount = 0;
    this.difficulty = 1;
    this.spawnTimer = 0;
    this.layoutWave = 1;
    this.isRotating = false;

    // Reset player position — face into the kitchen
    this.playerPosition.set(0, 1.6, 4);
    this.playerYaw = Math.PI; // face into the kitchen (toward +Z)
    this.playerPitch = 0;
    if (this.camera) {
      this.camera.position.copy(this.playerPosition);
      this.camera.rotation.set(0, 0, 0);
    }

    this.buildLayout(1);
    this.state = GAME_STATE.PLAYING;
    this.waveTimer = this.waveDuration;
    this.showWaveBanner('WAVE 1', 'The kitchen stirs...');
    this.updateHud();
  }

  buildLayout(waveNumber) {
    this.stations = [];
    const posSet = WAVE_POSITIONS[(waveNumber - 1) % WAVE_POSITIONS.length];
    STATION_BLUEPRINTS.forEach((b, i) => {
      const p = posSet[i];
      const x = (p.gx - 5) * GRID;
      const z = (p.gy - 3) * GRID;
      this.stations.push(new Station(b.id, b.type, x, z, b.color, b.label));
    });

    const transformMap = [null, 'rotate', 'swap'];
    this.layoutTransform = waveNumber < 3 ? transformMap[waveNumber] : null;
    this.layoutWave = waveNumber;
  }

  rotateCamera(yaw, pitch) {
    this.playerYaw += yaw;
    this.playerPitch += pitch;
    // Clamp pitch to avoid flipping
    this.playerPitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.playerPitch));

    if (this.camera) {
      this.camera.rotation.set(this.playerPitch, this.playerYaw, 0);
      this.camera.position.copy(this.playerPosition);
    }
  }

  movePlayer(dx, dz) {
    this.playerPosition.x += dx;
    this.playerPosition.z += dz;

    // Clamp to kitchen bounds
    const half = 18;
    this.playerPosition.x = Math.max(-half, Math.min(half, this.playerPosition.x));
    this.playerPosition.z = Math.max(-14, Math.min(14, this.playerPosition.z));

    this.playerPosition.y = 1.6; // eye level
    if (this.camera) this.camera.position.copy(this.playerPosition);
  }

  /* ---------- Interaction (raycast from center) ---------- */

  interact() {
    if (!this.camera) return;

    this.raycaster.setFromCamera(this.center, this.camera);

    // 1. Check plate pickup
    const plateHit = this.raycastNearest(this.plates, 4);
    if (plateHit && !this.holding) {
      this.holding = { type: 'plate', recipeId: plateHit.recipeId, ready: true };
      this.plates = this.plates.filter((p) => p.id !== plateHit.id);
      this.updateHud();
      return;
    }

    // 2. Check ghost serving
    const ghostHit = this.raycastNearest(this.ghosts, 5);
    if (ghostHit && this.holding && this.holding.type === 'plate') {
      this.servePlate(ghostHit);
      return;
    }

    // 3. Check station interaction
    const stationHit = this.raycastNearest(this.stations, 4);
    if (stationHit) {
      this.handleStation(stationHit);
    }
  }

  raycastNearest(objects, maxDist) {
    const hits = [];
    objects.forEach((obj) => {
      const dist = this.camera.position.distanceTo(obj.position);
      if (dist < maxDist) {
        // Also check it's roughly in front (dot product with camera forward)
        const dir = new THREE.Vector3().subVectors(obj.position, this.camera.position).normalize();
        const dot = dir.dot(this.getCameraForward());
        if (dot > 0.5) { // within ~60 degrees of center
          hits.push({ obj, dist, dot });
        }
      }
    });
    hits.sort((a, b) => a.dist - b.dist);
    return hits.length > 0 ? hits[0].obj : null;
  }

  getCameraForward() {
    const forward = new THREE.Vector3();
    if (this.camera) this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    return forward;
  }

  handleStation(station) {
    const held = this.holding;

    // PLATE station: place cooked item onto plate
    if (station.type === STATION_TYPE.PLATE && held && held.type === 'cooked' && held.ready) {
      const recipe = RECIPES[held.recipeId];
      if (recipe) {
        this.plates.push(new Plate(`plate-${this.nextIds.plate++}`, recipe.id,
          station.position.x, station.position.z));
        this.holding = null;
        const order = this.orders.find((o) => o.recipeId === recipe.id && o.status === 'pending');
        if (order) order.status = 'ready';
      }
      this.updateHud();
      return;
    }

    // PREP station: pick up ingredient
    if (station.type === STATION_TYPE.PREP && !held) {
      this.holding = { type: 'ingredient', stationId: station.id };
      this.updateHud();
      return;
    }

    // COOK stations: start cooking with ingredient
    const cookTypes = [STATION_TYPE.GRILL, STATION_TYPE.FRYER, STATION_TYPE.DRINK];
    if (cookTypes.includes(station.type) && held && held.type === 'ingredient') {
      const recipe = this.pickRecipeForStation(station.type);
      if (recipe) {
        this.holding = {
          type: 'cooking', recipeId: recipe.id, stationId: station.id,
          progress: 0, requiredTime: recipe.cookTime, ready: false,
        };
        station.state = 'active';
        station.progress = 0;
        station.requiredTime = recipe.cookTime;
        station.currentOrderId = 'player';
      }
      this.updateHud();
      return;
    }

    // COLLECT cooked item
    if (station.type !== STATION_TYPE.PREP && station.type !== STATION_TYPE.PLATE &&
        held && held.type === 'cooking' && held.stationId === station.id) {
      if (station.state === 'ready') {
        this.holding = { type: 'cooked', recipeId: held.recipeId, stationId: station.id, ready: true };
        station.state = 'dirty';
        station.currentOrderId = null;
        station.progress = 0;
      }
      this.updateHud();
      return;
    }
  }

  pickRecipeForStation(stationType) {
    const recipes = Object.values(RECIPES);
    return recipes.find((r) => r.stations.includes(stationType)) || recipes[0];
  }

  servePlate(ghost) {
    const order = ghost.order;
    const plate = this.holding;
    if (!order) { this.holding = null; this.updateHud(); return; }
    const recipe = RECIPES[plate.recipeId];
    if (!recipe || recipe.id !== order.recipeId) {
      this.holding = null; // wrong food
      this.updateHud();
      return;
    }
    if (!recipe.compatible.includes(order.constraint)) {
      this.holding = null; // constraint violation
      this.updateHud();
      return;
    }
    // Success
    order.status = 'served';
    const tip = Math.floor((order.patienceRemaining / order.maxPatience) * 20);
    this.totalTips += tip;
    this.servedCount++;
    this.orders = this.orders.filter((o) => o.id !== order.id);
    this.ghosts = this.ghosts.filter((g) => g.id !== ghost.id);
    ghost.served = true;
    this.holding = null;
    this.updateHud();
  }

  /* ---------- Update ---------- */

  update(dt) {
    if (this.state === GAME_STATE.MENU || this.state === GAME_STATE.GAME_OVER) return;

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer < 0) this.waveBannerTimer = 0;
    }

    if (this.state === GAME_STATE.BETWEEN_WAVES) {
      if (this.isRotating) {
        this.applyRotation(dt);
        if (!this.isRotating) {
          this.state = GAME_STATE.PLAYING;
          this.waveTimer = this.waveDuration;
        }
      } else {
        this.betweenWaveTimer -= dt;
        if (this.betweenWaveTimer <= 0) {
          this.state = GAME_STATE.PLAYING;
          this.waveTimer = this.waveDuration;
        }
      }
      return;
    }

    // PLAYING
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) {
      this.endWave();
      return;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.ghosts.length < 4) {
      this.spawnOrder();
      this.spawnTimer = this.spawnInterval * (1.15 - this.difficulty * 0.1);
    }

    this.stations.forEach((s) => {
      if (s.state === 'active') {
        s.progress += dt;
        if (s.progress >= s.requiredTime) {
          s.state = 'ready';
          s.progress = 1;
        }
      }
    });

    this.orders.forEach((o) => {
      o.patienceRemaining -= dt;
      if (o.patienceRemaining <= 0 && o.status !== 'served') {
        o.status = 'failed';
      }
    });
    this.orders = this.orders.filter((o) => o.status !== 'failed');

    const activeGhostIds = new Set(this.orders.map((o) => o.ghostId));
    this.ghosts = this.ghosts.filter((g) => activeGhostIds.has(g.id));
    this.ghosts.forEach((g) => { g.bob += dt * 4; });

    this.updateHud();
  }

  endWave() {
    const next = this.layoutWave + 1;
    if (next > 3) {
      this.endShift();
      return;
    }

    this.orders.forEach((o) => {
      if (o.status !== 'served') {
        o.status = 'failed';
        this.failedCount++;
      }
    });
    this.orders = [];
    this.ghosts = [];
    this.plates = [];
    this.holding = null;

    // Setup rotation to next layout
    this.rotateStart = {};
    this.stations.forEach((s) => {
      this.rotateStart[s.id] = { x: s.position.x, z: s.position.z };
    });

    this.buildLayout(next);

    this.rotateTarget = {};
    this.stations.forEach((s) => {
      this.rotateTarget[s.id] = { x: s.position.x, z: s.position.z };
    });

    // Reset stations to start for animation
    this.stations.forEach((s) => {
      const st = this.rotateStart[s.id];
      s.position.x = st.x;
      s.position.z = st.z;
    });

    this.isRotating = true;
    this.rotateProgress = 0;
    this.rotateDuration = 1.5;

    this.difficulty += 0.25;
    this.spawnInterval = Math.max(3, this.spawnInterval - 0.8);

    this.state = GAME_STATE.BETWEEN_WAVES;
    this.showWaveBanner(`WAVE ${next}`, TRANSFORM_NAMES[this.layoutTransform] || '');
    this.updateHud();
  }

  applyRotation(dt) {
    if (!this.isRotating) return;
    this.rotateProgress += dt / this.rotateDuration;
    const t = Math.min(1, this.rotateProgress);
    const ease = 1 - Math.pow(1 - t, 3);

    this.stations.forEach((s) => {
      const start = this.rotateStart[s.id];
      const target = this.rotateTarget[s.id];
      if (!start || !target) return;
      s.position.x = start.x + (target.x - start.x) * ease;
      s.position.z = start.z + (target.z - start.z) * ease;
    });

    if (t >= 1) {
      this.isRotating = false;
      this.rotateProgress = 0;
    }
  }

  endShift() {
    this.state = GAME_STATE.GAME_OVER;
    this.updateHud();
  }

  spawnOrder() {
    const def = GHOSTS[Math.floor(Math.random() * GHOSTS.length)];
    const recipeId = Object.keys(RECIPES)[Math.floor(Math.random() * Object.keys(RECIPES).length)];
    const recipe = RECIPES[recipeId];
    const patience = def.basePatience * Math.max(0.5, 1 - (this.difficulty - 1) * 0.1);

    const order = {
      id: `order-${this.nextIds.order++}`,
      ghostId: `ghost-${this.nextIds.ghost++}`,
      recipeId,
      constraint: def.constraint,
      patienceRemaining: patience,
      maxPatience: patience,
      status: 'pending',
      tableNumber: Math.floor(Math.random() * 12) + 1,
    };

    this.orders.push(order);
    const idx = this.ghosts.length;
    const x = 18 + Math.sin(idx) * 2;
    const z = -6 + idx * 3;
    this.ghosts.push(new Ghost(order.ghostId, def, order, x, z));
  }

  /* ---------- HUD ---------- */

  updateHud() {
    document.getElementById('waveDisplay').textContent = `${this.layoutWave} / 3`;
    document.getElementById('tipsDisplay').textContent = `$${this.totalTips}`;
    document.getElementById('servedDisplay').textContent = this.servedCount;
    document.getElementById('failedDisplay').textContent = this.failedCount;

    const heldEl = document.getElementById('heldItem');
    if (heldEl) {
      if (this.holding) {
        const recipe = RECIPES[this.holding.recipeId];
        const name = recipe ? recipe.name :
          (this.holding.type === 'ingredient' ? 'Ingredient' : 'Plate');
        heldEl.textContent = this.holding.type + ': ' + name;
        heldEl.style.display = 'block';
      } else {
        heldEl.style.display = 'none';
      }
    }
  }

  showWaveBanner(title, sub) {
    const el = document.getElementById('wave-banner');
    const t = document.getElementById('waveBannerText');
    const s = document.getElementById('waveBannerSub');
    if (t) t.textContent = title;
    if (s) s.textContent = sub;
    el.classList.remove('hidden');
    this.waveBannerTimer = this.waveBannerDuration;
    setTimeout(() => el.classList.add('hidden'), this.waveBannerDuration * 1000);
  }
}
