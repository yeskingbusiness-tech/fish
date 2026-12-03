/**
 * Dead Hungry — Server-side simulation.
 * Pure game logic with no DOM/canvas dependencies.
 * Runs inside each room on the server; authoritative source of truth.
 */

import { GhostPresets, ConstraintType } from './models/ghost.js';
import { RecipePresets, StationType } from './models/recipe.js';
import { Station, StationState } from './models/station.js';
import { KitchenLayout, TransformationType } from './models/kitchenLayout.js';
import { Order, OrderStatus } from './models/order.js';
import { Player, PlayerRole } from './models/player.js';
import { Shift, ShiftPhase } from './models/shift.js';

const KITCHEN_X = 80;
const KITCHEN_Y = 100;
const KITCHEN_W = 800;
const KITCHEN_H = 460;
const GRID_W = 10;
const GRID_H = 6;
const CELL_W = KITCHEN_W / GRID_W;
const CELL_H = KITCHEN_H / GRID_H;
const SCREEN_W = 960;
const SCREEN_H = 640;

const STATION_BLUEPRINTS = [
  { id: 'prep-1', type: StationType.PREP, gx: 1, gy: 1, label: 'PREP', color: '#6366f1' },
  { id: 'grill-1', type: StationType.GRILL, gx: 4, gy: 1, label: 'GRILL', color: '#ef4444' },
  { id: 'fryer-1', type: StationType.FRYER, gx: 7, gy: 1, label: 'FRYER', color: '#f59e0b' },
  { id: 'drink-1', type: StationType.DRINK, gx: 1, gy: 4, label: 'DRINK', color: '#06b6d4' },
  { id: 'plate-1', type: StationType.PLATING, gx: 7, gy: 4, label: 'PLATING', color: '#a78bfa' },
];

const RECIPE_LIST = [
  RecipePresets.burger,
  RecipePresets.pizza,
  RecipePresets.soda,
  RecipePresets.specialty_drink,
  RecipePresets.dessert,
];

const GHOST_LIST = [
  GhostPresets.ghost,
  GhostPresets.witch,
  GhostPresets.demon,
  GhostPresets.mummy,
];

const RECIPE_MAP = Object.fromEntries(
  RECIPE_LIST.map((r) => [r.id, r])
);

const GAME_STATE = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  BETWEEN_WAVES: 'BETWEEN_WAVES',
  GAME_OVER: 'GAME_OVER',
};

export class Simulation {
  constructor() {
    this.players = new Map(); // id -> Player
    this.playerUsernames = new Map(); // id -> username
    this.stations = [];
    this.layout = null;
    this.orders = [];
    this.ghosts = [];
    this.plates = [];
    this.nextPlateId = 1;
    this.nextOrderId = 1;
    this.nextGhostId = 1;
    this.state = GAME_STATE.MENU;
    this.waveTimer = 0;
    this.waveDuration = 90;
    this.betweenWaveTimer = 0;
    this.betweenWaveDuration = 5;
    this.spawnTimer = 0;
    this.spawnInterval = 7;
    this.difficulty = 1;
    this.shift = null;
    this.playerCount = 0;
    this.lastStateId = 0;
  }

  /* ---------- Room / players ---------- */

  addPlayer(playerId, username) {
    const roles = [PlayerRole.GRILL, PlayerRole.FRYER, PlayerRole.PREP, PlayerRole.RUNNER];
    const idx = this.players.size;
    const startPositions = [
      { x: 140, y: 300 },
      { x: 720, y: 300 },
      { x: 140, y: 490 },
      { x: 720, y: 490 },
    ];
    const pos = startPositions[idx % startPositions.length];
    const player = new Player({
      id: playerId,
      name: username,
      role: roles[idx % roles.length],
      position: { ...pos },
    });
    this.players.set(playerId, player);
    this.playerUsernames.set(playerId, username);
    this.playerCount = this.players.size;
    return player;
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
    this.playerUsernames.delete(playerId);
    this.playerCount = this.players.size;
    // Drop anything they were holding
  }

  /* ---------- Game start ---------- */

  startShift() {
    this.players.forEach((p) => {
      p.holdingItem = null;
      p.position = { ...p.position };
    });
    this.orders = [];
    this.ghosts = [];
    this.plates = [];
    this.nextPlateId = 1;
    this.nextOrderId = 1;
    this.nextGhostId = 1;
    this.spawnTimer = 0;
    this.difficulty = 1;
    this.shift = new Shift({ layouts: [], waveCount: 3 });
    this.buildLayout(1);
    this.state = GAME_STATE.PLAYING;
    this.waveTimer = this.waveDuration;
    this.lastStateId++;
  }

  buildLayout(waveNumber) {
    const blueprints = [...STATION_BLUEPRINTS];
    const positionSets = [
      [{ gx: 1, gy: 1 }, { gx: 4, gy: 1 }, { gx: 7, gy: 1 }, { gx: 1, gy: 4 }, { gx: 7, gy: 4 }],
      [{ gx: 7, gy: 1 }, { gx: 1, gy: 1 }, { gx: 4, gy: 4 }, { gx: 7, gy: 4 }, { gx: 1, gy: 4 }],
      [{ gx: 4, gy: 4 }, { gx: 7, gy: 4 }, { gx: 1, gy: 1 }, { gx: 4, gy: 1 }, { gx: 7, gy: 1 }],
    ];
    const posSet = positionSets[(waveNumber - 1) % positionSets.length];

    const placements = blueprints.map((b, i) => {
      const p = posSet[i];
      return {
        stationId: b.id,
        type: b.type,
        x: p.gx,
        y: p.gy,
        zone: 'main',
        label: b.label,
        color: b.color,
      };
    });

    let transform = null;
    if (waveNumber === 1) transform = TransformationType.ROTATE;
    if (waveNumber === 2) transform = TransformationType.SWAP;

    this.layout = {
      id: `layout-w${waveNumber}`,
      waveNumber,
      stations: placements,
      transformationToNext: transform,
    };

    this.rebuildStations();
  }

  rebuildStations() {
    this.stations = this.layout.stations.map((s) => {
      const px = KITCHEN_X + (s.x + 0.5) * CELL_W;
      const py = KITCHEN_Y + (s.y + 0.5) * CELL_H;
      return new Station({
        id: s.stationId,
        type: s.type,
        position: { x: px, y: py },
        visual: s.color,
      });
    });
  }

  transformLayout() {
    const nextWave = this.layout.waveNumber + 1;
    const transform = this.layout.transformationToNext;
    const newStations = this.layout.stations.map((s) => {
      let nx = s.x, ny = s.y, nz = s.zone;
      if (transform === TransformationType.ROTATE) {
        nx = GRID_H - 1 - s.y;
        ny = s.x;
      } else if (transform === TransformationType.SWAP) {
        nx = s.x < GRID_W / 2 ? s.x + GRID_W / 2 : s.x - GRID_W / 2;
      } else if (transform === TransformationType.SPLIT) {
        nz = s.x < GRID_W / 2 ? 'a' : 'b';
      }
      return { ...s, x: nx, y: ny, zone: nz };
    });
    this.layout = {
      id: `layout-w${nextWave}`,
      waveNumber: nextWave,
      stations: newStations,
      transformationToNext: nextWave < 3 ? TransformationType.SPLIT : null,
    };
    this.rebuildStations();
  }

  /* ---------- Input ---------- */

  applyInput(playerId, dx, dy, interact) {
    const player = this.players.get(playerId);
    if (!player) return;

    // Movement (clamped)
    const speed = 160;
    // dt handled by tick; here we accumulate direction
    player._inputDx = dx;
    player._inputDy = dy;

    if (interact) {
      this.handleInteract(player);
    }
  }

  /* ---------- Tick ---------- */

  tick(dt) {
    if (this.state === GAME_STATE.MENU || this.state === GAME_STATE.GAME_OVER) {
      return this.getState();
    }

    // Apply movement
    this.players.forEach((player) => {
      if (player._inputDx !== 0 || player._inputDy !== 0) {
        player.position.x += player._inputDx * 160 * dt;
        player.position.y += player._inputDy * 160 * dt;
        player.position.x = Math.max(30, Math.min(SCREEN_W - 30, player.position.x));
        player.position.y = Math.max(30, Math.min(SCREEN_H - 30, player.position.y));
      }
      player._inputDx = 0;
      player._inputDy = 0;
      player.isMoving = player._inputDx !== 0 || player._inputDy !== 0;
    });

    // PLAYING
    if (this.state === GAME_STATE.PLAYING) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.endWave();
      } else {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0 && this.ghosts.length < 4) {
          this.spawnOrder();
          this.spawnTimer = this.spawnInterval * (1.15 - this.difficulty * 0.1);
        }

        this.stations.forEach((s) => s.tick(dt));
        this.orders.forEach((o) => o.tick(dt));

        this.orders.forEach((o) => {
          if (o.isExpired() && o.status !== OrderStatus.SERVED) {
            o.status = OrderStatus.FAILED;
          }
        });
        this.orders = this.orders.filter((o) => o.status !== OrderStatus.FAILED);

        const activeGhostIds = new Set(this.orders.map((o) => o.ghostId));
        this.ghosts = this.ghosts.filter((g) => activeGhostIds.has(g.id));
        this.ghosts.forEach((g) => {
          g.bob = (g.bob || 0) + dt * 3;
        });
      }
    } else if (this.state === GAME_STATE.BETWEEN_WAVES) {
      this.betweenWaveTimer -= dt;
      if (this.betweenWaveTimer <= 0) {
        this.startNextWave();
      }
    }

    this.lastStateId++;
    return this.getState();
  }

  /* ---------- Wave / shift ---------- */

  startNextWave() {
    const nextWave = this.layout.waveNumber + 1;
    if (nextWave > 3) {
      this.endShift();
      return;
    }
    this.transformLayout();
    this.state = GAME_STATE.PLAYING;
    this.waveTimer = this.waveDuration;
    this.difficulty += 0.25;
    this.spawnInterval = Math.max(3, this.spawnInterval - 0.8);
    this.clearOrders();
  }

  clearOrders() {
    this.orders = [];
    this.ghosts = [];
    this.plates = [];
    this.players.forEach((p) => { p.holdingItem = null; });
  }

  endWave() {
    this.state = GAME_STATE.BETWEEN_WAVES;
    this.betweenWaveTimer = this.betweenWaveDuration;
    this.orders.forEach((o) => {
      if (o.status !== OrderStatus.SERVED) {
        o.status = OrderStatus.FAILED;
        this.shift.failedOrders.push(o);
      }
    });
    this.orders = [];
    this.ghosts = [];
  }

  endShift() {
    this.state = GAME_STATE.GAME_OVER;
  }

  /* ---------- Interactions ---------- */

  handleInteract(player) {
    // 1. Deliver plate to ghost
    if (player.holdingItem && player.holdingItem.type === 'plate') {
      const ghost = this.getGhostAt(player.position.x, player.position.y);
      if (ghost) {
        this.deliverPlate(player, ghost);
        return;
      }
    }

    // 2. Pick up plate at plating station
    const plate = this.getPlateAt(player.position.x, player.position.y);
    if (plate && !player.holdingItem) {
      player.holdingItem = { type: 'plate', plateId: plate.id, recipeId: plate.recipeId };
      this.plates = this.plates.filter((p) => p.id !== plate.id);
      return;
    }

    // 3. Station interaction
    const station = this.getStationAt(player.position.x, player.position.y);
    if (station) {
      this.handleStation(player, station);
    }
  }

  getStationAt(x, y) {
    return this.stations.find((s) => Math.hypot(x - s.position.x, y - s.position.y) < 42);
  }

  getPlateAt(x, y) {
    return this.plates.find((p) => Math.hypot(x - p.x, y - p.y) < 30);
  }

  getGhostAt(x, y) {
    return this.ghosts.find((g) => Math.hypot(x - g.x, y - g.y) < 42);
  }

  handleStation(player, station) {
    const held = player.holdingItem;

    if (station.type === StationType.PLATING && held && held.type === 'cooked' && held.ready) {
      const recipe = RECIPE_MAP[held.recipeId];
      if (recipe) {
        this.plates.push({
          id: `plate-${this.nextPlateId++}`,
          recipeId: recipe.id,
          x: station.position.x,
          y: station.position.y,
        });
        player.holdingItem = null;
        const o = this.orders.find((ord) =>
          ord.recipeId === recipe.id && ord.status === OrderStatus.PENDING
        );
        if (o) o.status = OrderStatus.READY;
      }
      return;
    }

    if (station.type === StationType.PREP && !held) {
      player.holdingItem = { type: 'ingredient', stationId: station.id };
      return;
    }

    const cookTypes = [StationType.GRILL, StationType.FRYER, StationType.FLAT_TOP, StationType.DRINK];
    if (cookTypes.includes(station.type) && held && held.type === 'ingredient') {
      const recipe = this.pickRecipeForStation(station.type);
      if (recipe) {
        player.holdingItem = {
          type: 'cooking',
          recipeId: recipe.id,
          stationId: station.id,
          progress: 0,
          requiredTime: recipe.cookTimeSeconds,
        };
        station.startOrder(`player-${player.id}`, recipe.cookTimeSeconds);
      }
      return;
    }

    if (
      station.type !== StationType.PREP &&
      station.type !== StationType.PLATING &&
      held && held.type === 'cooking' && held.stationId === station.id
    ) {
      if (station.state === StationState.READY) {
        player.holdingItem = {
          type: 'cooked',
          recipeId: held.recipeId,
          stationId: station.id,
          ready: true,
        };
        station.complete();
      }
      return;
    }
  }

  pickRecipeForStation(stationType) {
    return RECIPE_LIST.find((r) => r.stations.includes(stationType)) || RECIPE_LIST[0];
  }

  deliverPlate(player, ghost) {
    const order = this.orders.find((o) => o.ghostId === ghost.id);
    const plate = player.holdingItem;
    if (!order) {
      player.holdingItem = null;
      return;
    }
    const recipe = RECIPE_MAP[plate.recipeId];
    if (!recipe || recipe.id !== order.recipeId) {
      player.holdingItem = null;
      return;
    }
    if (!recipe.acceptsConstraint(order.constraintType)) {
      player.holdingItem = null;
      return;
    }
    order.markServed();
    this.shift.completedOrders.push(order);
    this.shift.totalTips += order.tip;
    this.orders = this.orders.filter((o) => o.id !== order.id);
    this.ghosts = this.ghosts.filter((g) => g.id !== ghost.id);
    player.holdingItem = null;
  }

  spawnOrder() {
    const ghost = GHOST_LIST[Math.floor(Math.random() * GHOST_LIST.length)];
    const recipe = RECIPE_LIST[Math.floor(Math.random() * RECIPE_LIST.length)];
    const patience = ghost.patienceForOrder(Math.max(0.5, 1 - (this.difficulty - 1) * 0.12));

    const order = new Order({
      id: `order-${this.nextOrderId++}`,
      ghostId: `ghost-${this.nextGhostId++}`,
      recipeId: recipe.id,
      constraintType: ghost.constraintType,
      patienceSeconds: patience,
      tableNumber: Math.floor(Math.random() * 12) + 1,
    });

    this.orders.push(order);
    const idx = this.ghosts.length;
    this.ghosts.push({
      id: order.ghostId,
      ghost,
      recipe,
      order,
      x: SCREEN_W - 100,
      y: 130 + (idx % 4) * 115,
      bob: 0,
      served: false,
    });
  }

  /* ---------- Serialization ---------- */

  getState() {
    return {
      stateId: this.lastStateId,
      gameState: this.state,
      wave: this.layout ? this.layout.waveNumber : 1,
      waveTimer: Math.max(0, this.waveTimer),
      betweenWaveTimer: Math.max(0, this.betweenWaveTimer),
      difficulty: this.difficulty,
      players: [...this.players.entries()].map(([id, p]) => ({
        id,
        username: this.playerUsernames.get(id) || 'Player',
        x: p.position.x,
        y: p.position.y,
        role: p.role,
        holdingItem: p.holdingItem,
        isMoving: p.isMoving,
      })),
      stations: this.stations.map((s) => ({
        id: s.id,
        type: s.type,
        x: s.position.x,
        y: s.position.y,
        state: s.state,
        progress: s.progress,
      })),
      orders: this.orders.map((o) => ({
        id: o.id,
        ghostId: o.ghostId,
        recipeId: o.recipeId,
        constraintType: o.constraintType,
        patiencePercent: o.patiencePercent(),
        status: o.status,
        tableNumber: o.tableNumber,
      })),
      ghosts: this.ghosts.map((g) => ({
        id: g.id,
        name: g.ghost.name,
        type: g.ghost.type,
        x: g.x,
        y: g.y,
        bob: g.bob,
        patiencePercent: g.order ? g.order.patiencePercent() : 1,
      })),
      plates: this.plates.map((p) => ({
        id: p.id,
        recipeId: p.recipeId,
        x: p.x,
        y: p.y,
      })),
      score: this.shift ? this.shift.score() : { completed: 0, failed: 0, totalTips: 0 },
    };
  }
}
