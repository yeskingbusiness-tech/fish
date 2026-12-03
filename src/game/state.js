/**
 * Game state — wave system, order spawning, scoring, win/loss.
 */

import { Ghost } from './ghosts.js';

export class GameState {
  constructor(game) {
    this.game = game;
    this.wave = 1;
    this.waveCount = 3;
    this.waveDuration = 110;
    this.waveTimer = 0;
    this.betweenTimer = 0;
    this.difficulty = 1;
    this.spawnTimer = 0;
    this.spawnInterval = 6;
    this.servedCount = 0;
    this.failedCount = 0;
    this.totalTips = 0;
    this.reviews = 0;
    this.ratingSum = 0;
    this.nextIds = { order: 1, ghost: 1, plate: 1 };
  }

  startShift() {
    const { game } = this;
    game.ghosts.length = 0;
    game.orders.length = 0;
    game.plates.length = 0;
    game.holding = null;
    this.servedCount = 0;
    this.failedCount = 0;
    this.totalTips = 0;
    this.reviews = 0;
    this.ratingSum = 0;
    this.difficulty = 1;
    this.spawnTimer = 0;
    this.wave = 1;
    game.stations.length = 0;
    this.buildLayout(1);
    game.stateStr = 'PLAYING';
    this.waveTimer = this.waveDuration;
    this.spawnOrder();
    game.updateHud();
  }

  buildLayout(waveNumber) {
    const { stations } = this.game;
    const defs = [
      { id: 'prep-1', type: 'prep', x: -10, z: -24, label: 'PREP', color: 0x6366f1 },
      { id: 'grill-1', type: 'grill', x: -3, z: -24, label: 'GRILL', color: 0xef4444 },
      { id: 'fryer-1', type: 'fryer', x: 4, z: -24, label: 'FRYER', color: 0xf59e0b },
      { id: 'drink-1', type: 'drink', x: -15, z: -24, label: 'DRINK', color: 0x06b6d4 },
      { id: 'plate-1', type: 'plate', x: 0, z: -17, label: 'PLATE', color: 0xa78bfa },
    ];
    defs.forEach(d => stations.push({
      id: d.id, type: d.type, x: d.x, z: d.z, label: d.label, color: d.color,
      state: 'idle', progress: 0, requiredTime: 0, currentOrderId: null,
    }));
    this.wave = waveNumber;
  }

  spawnOrder() {
    const { game } = this;
    const { GHOST_DEFS, RECIPES } = game;
    const def = GHOST_DEFS[Math.floor(Math.random() * GHOST_DEFS.length)];
    const recipeId = Object.keys(RECIPES)[Math.floor(Math.random() * Object.keys(RECIPES).length)];
    const recipe = RECIPES[recipeId];
    const patience = def.basePatience * Math.max(0.5, 1 - (this.difficulty - 1) * 0.1);
    const order = {
      id: `order-${this.nextIds.order++}`,
      ghostId: `ghost-${this.nextIds.ghost++}`,
      recipeId, constraint: def.constraint,
      patienceRemaining: patience, maxPatience: patience,
      status: 'pending', tableNumber: Math.floor(Math.random() * 12) + 1,
    };
    game.orders.push(order);
    const idx = game.ghosts.length;
    const x = 18 + Math.sin(idx) * 2;
    const z = -6 + idx * 3;
    game.ghosts.push(new Ghost(order.ghostId, def, order, x, z));
    game.updateHud();
  }

  update(dt) {
    const { game } = this;

    if (game.stateStr === 'PLAYING') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.endWave();

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && game.ghosts.length < 4) {
        this.spawnOrder();
        this.spawnTimer = this.spawnInterval * (1.2 - this.difficulty * 0.1);
      }

      // Stations cook
      game.stations.forEach(s => {
        if (s.state === 'active') {
          s.progress += dt;
          if (s.progress >= s.requiredTime) { s.state = 'ready'; s.progress = 1; }
        }
      });

      // Orders patience
      game.orders.forEach(o => {
        o.patienceRemaining -= dt;
        if (o.patienceRemaining <= 0 && o.status !== 'served') o.status = 'failed';
      });
      game.orders = game.orders.filter(o => o.status !== 'failed');

      // Ghost cleanup + bob
      const activeGhostIds = new Set(game.orders.map(o => o.ghostId));
      game.ghosts = game.ghosts.filter(g => activeGhostIds.has(g.id));
      game.ghosts.forEach(g => { g.bob += dt * 4; });

      game.updateHud();
    } else if (game.stateStr === 'BETWEEN_WAVES') {
      this.betweenTimer -= dt;
      if (this.betweenTimer <= 0) this.startNextWave();
    }
  }

  endWave() {
    const { game } = this;
    game.stateStr = 'BETWEEN_WAVES';
    this.betweenTimer = 3;
    game.orders.forEach(o => { if (o.status !== 'served') { o.status = 'failed'; this.failedCount++; } });
    game.orders.length = 0;
    game.ghosts.length = 0;
    game.plates.length = 0;
    game.holding = null;
    game.updateHud();
  }

  startNextWave() {
    const { game } = this;
    const next = this.wave + 1;
    if (next > this.waveCount) {
      game.stateStr = 'GAME_OVER';
      game.updateHud();
      return;
    }
    game.stateStr = 'PLAYING';
    this.waveTimer = this.waveDuration;
    this.difficulty += 0.25;
    this.spawnTimer = 0;
    this.buildLayout(next);
    this.spawnOrder();
    game.updateHud();
  }
}
