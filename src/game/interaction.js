/**
 * Interaction logic — picking up ingredients, cooking, plating, serving.
 */

import * as THREE from 'three';
import { RECIPES, STATION_TYPE, CONSTRAINT } from './recipes.js';

export class Interaction {
  constructor(game) {
    this.game = game;
    this.raycaster = new THREE.Raycaster();
    this.center = new THREE.Vector2(0, 0);
  }

  interact() {
    const { game, camera } = this.game;
    if (!camera) return;
    this.raycaster.setFromCamera(this.center, camera);

    // 1. Plate pickup
    const plate = this.getPlateNear(camera.position, 3);
    if (plate && !game.holding) {
      game.holding = { type: 'plate', recipeId: plate.recipeId, ready: true };
      game.plates = game.plates.filter(p => p.id !== plate.id);
      game.updateHud();
      return;
    }

    // 2. Serve ghost
    const ghost = this.getGhostNear(camera.position, 5);
    if (ghost && game.holding && game.holding.type === 'plate') {
      this.servePlate(ghost);
      return;
    }

    // 3. Station
    const station = this.getStationNear(camera.position, 4);
    if (station) this.handleStation(station);
  }

  getStationNear(pos, radius = 4) {
    return this.game.stations.find(s =>
      pos.distanceTo(new THREE.Vector3(s.x, 0, s.z)) < radius
    );
  }

  getPlateNear(pos, radius = 3) {
    return this.game.plates.find(p =>
      pos.distanceTo(new THREE.Vector3(p.x, 0, p.z)) < radius
    );
  }

  getGhostNear(pos, radius = 5) {
    return this.game.ghosts.find(g => !g.served &&
      pos.distanceTo(new THREE.Vector3(g.x, 0, g.z)) < radius
    );
  }

  handleStation(station) {
    const { game } = this;
    const h = game.holding;

    // PLATE station: place cooked item onto plate
    if (station.type === STATION_TYPE.PLATE && h && h.type === 'cooked' && h.ready) {
      const recipe = RECIPES[h.recipeId];
      if (recipe) {
        game.plates.push({ id: `plate-${game.nextIds.plate++}`, recipeId: recipe.id, x: station.x, z: station.z });
        game.holding = null;
        const o = game.orders.find(ord => ord.recipeId === recipe.id && ord.status === 'pending');
        if (o) o.status = 'ready';
      }
      game.updateHud();
      return;
    }

    // PREP station: pick up ingredient
    if (station.type === STATION_TYPE.PREP && !h) {
      game.holding = { type: 'ingredient', stationId: station.id };
      game.updateHud();
      return;
    }

    // COOK stations: start cooking with ingredient
    const cookTypes = [STATION_TYPE.GRILL, STATION_TYPE.FRYER, STATION_TYPE.DRINK];
    if (cookTypes.includes(station.type) && h && h.type === 'ingredient') {
      const recipe = this.pickRecipeForStation(station.type);
      if (recipe) {
        game.holding = {
          type: 'cooking', recipeId: recipe.id, stationId: station.id,
          progress: 0, requiredTime: recipe.cookTime, ready: false,
        };
        station.state = 'active';
        station.progress = 0;
        station.requiredTime = recipe.cookTime;
        station.currentOrderId = 'player';
      }
      game.updateHud();
      return;
    }

    // COLLECT cooked item
    if (station.type !== STATION_TYPE.PREP && station.type !== STATION_TYPE.PLATE &&
        h && h.type === 'cooking' && h.stationId === station.id) {
      if (station.state === 'ready') {
        game.holding = { type: 'cooked', recipeId: h.recipeId, stationId: station.id, ready: true };
        station.state = 'dirty';
        station.currentOrderId = null;
        station.progress = 0;
      }
      game.updateHud();
      return;
    }
  }

  pickRecipeForStation(stationType) {
    const { RECIPES } = this.game;
    const recipes = Object.values(RECIPES);
    return recipes.find(r => r.stations.includes(stationType)) || recipes[0];
  }

  servePlate(ghost) {
    const { game } = this;
    const order = ghost.order;
    const plate = game.holding;
    if (!order) { game.holding = null; game.updateHud(); return; }
    const recipe = RECIPES[plate.recipeId];
    if (!recipe || recipe.id !== order.recipeId) { game.holding = null; game.updateHud(); return; }
    if (!recipe.compatible.includes(order.constraint)) { game.holding = null; game.updateHud(); return; }

    // Success
    order.status = 'served';
    const pct = order.patienceRemaining / order.maxPatience;
    const tip = Math.floor(pct * 20);
    const rating = pct > 0.7 ? 1 : pct > 0.4 ? 0 : -1;
    game.totalTips += tip;
    game.servedCount++;
    game.reviews++;
    game.ratingSum += rating;
    game.orders = game.orders.filter(o => o.id !== order.id);
    game.ghosts = game.ghosts.filter(g => g.id !== ghost.id);
    ghost.served = true;
    game.holding = null;
    game.updateHud();
  }
}
