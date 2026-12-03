/**
 * Player model — one co-op participant (1–4 players).
 */

export const PlayerRole = {
  GRILL: 'grill',
  FRYER: 'fryer',
  PREP: 'prep',
  RUNNER: 'runner', // expo / delivery
  FLEX: 'flex',     // can work any station
};

export class Player {
  constructor({ id, name, role = PlayerRole.FLEX, position = { x: 0, y: 0 } }) {
    this.id = id;
    this.name = name;
    this.role = role;
    this.position = { ...position };
    this.holdingItem = null; // ingredient | plate | null
    this.isMoving = false;
  }

  moveTo(x, y) {
    this.position = { x, y };
    this.isMoving = true;
  }

  pickUp(item) {
    if (this.holdingItem) return false;
    this.holdingItem = item;
    return true;
  }

  drop() {
    const item = this.holdingItem;
    this.holdingItem = null;
    return item;
  }

  canUseStation(stationType) {
    if (this.role === PlayerRole.FLEX) return true;
    return this.role === stationType;
  }
}
