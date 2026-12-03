/**
 * Shift model — a full 3-wave session with scoring.
 */

export const ShiftPhase = {
  BETWEEN_WAVES: 'between_waves',
  WAVE_ACTIVE: 'wave_active',
  SHIFT_ENDED: 'shift_ended',
};

export class Shift {
  constructor({ layouts = [], waveCount = 3 }) {
    this.layouts = layouts; // KitchenLayout[] — one per wave
    this.waveCount = waveCount;
    this.currentWaveIndex = 0;
    this.phase = ShiftPhase.BETWEEN_WAVES;
    this.orders = []; // Order[]
    this.completedOrders = [];
    this.failedOrders = [];
    this.totalTips = 0;
    this.startedAt = null;
    this.endedAt = null;
  }

  currentLayout() {
    return this.layouts[this.currentWaveIndex];
  }

  startWave() {
    if (this.currentWaveIndex >= this.waveCount) {
      this.phase = ShiftPhase.SHIFT_ENDED;
      this.endedAt = Date.now();
      return false;
    }
    this.phase = ShiftPhase.WAVE_ACTIVE;
    this.startedAt = Date.now();
    return true;
  }

  endWave() {
    // Move failed pending orders to failed list
    const stillPending = this.orders.filter(
      (o) => o.status === 'pending' || o.status === 'prep' || o.status === 'cooking'
    );
    this.failedOrders.push(...stillPending);
    this.orders = this.orders.filter((o) => o.status === 'served' || o.status === 'ready');

    this.currentWaveIndex += 1;
    if (this.currentWaveIndex < this.waveCount) {
      this.phase = ShiftPhase.BETWEEN_WAVES;
      // Apply layout transformation to next wave
      const current = this.currentLayout();
      const previous = this.layouts[this.currentWaveIndex - 1];
      if (previous && previous.transformationToNext) {
        // The next layout's placements are produced by transforming the previous
        // (in a real engine, the next layout would be regenerated here)
      }
    } else {
      this.phase = ShiftPhase.SHIFT_ENDED;
      this.endedAt = Date.now();
    }
  }

  addOrder(order) {
    this.orders.push(order);
  }

  serveOrder(orderId) {
    const order = this.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'ready') return false;
    order.markServed();
    this.completedOrders.push(order);
    this.totalTips += order.tip;
    this.orders = this.orders.filter((o) => o.id !== orderId);
    return true;
  }

  score() {
    return {
      completed: this.completedOrders.length,
      failed: this.failedOrders.length,
      totalTips: this.totalTips,
      wavesCompleted: this.currentWaveIndex,
    };
  }

  isComplete() {
    return this.phase === ShiftPhase.SHIFT_ENDED;
  }
}
