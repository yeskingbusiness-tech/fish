/**
 * Station model — a single piece of kitchen equipment with state.
 */

export const StationState = {
  IDLE: 'idle',
  ACTIVE: 'active',
  READY: 'ready',
  DIRTY: 'dirty',
  BROKEN: 'broken',
};

export class Station {
  constructor({ id, type, position, visual }) {
    this.id = id;
    this.type = type; // StationType
    this.position = position; // { x, y } in kitchen grid
    this.state = StationState.IDLE;
    this.currentOrderId = null;
    this.progress = 0; // 0..1
    this.requiredTime = 0;
    this.dirty = false;
    this.visual = visual;
  }

  startOrder(orderId, requiredTimeSeconds) {
    if (this.state !== StationState.IDLE) return false;
    this.state = StationState.ACTIVE;
    this.currentOrderId = orderId;
    this.progress = 0;
    this.requiredTime = requiredTimeSeconds;
    return true;
  }

  tick(deltaSeconds) {
    if (this.state !== StationState.ACTIVE) return;
    this.progress = Math.min(1, this.progress + deltaSeconds / this.requiredTime);
    if (this.progress >= 1) {
      this.state = StationState.READY;
    }
  }

  complete() {
    if (this.state === StationState.READY) {
      this.state = StationState.DIRTY;
      const orderId = this.currentOrderId;
      this.currentOrderId = null;
      this.progress = 0;
      this.requiredTime = 0;
      return orderId;
    }
    return null;
  }

  clean() {
    this.state = StationState.IDLE;
    this.dirty = false;
  }
}
