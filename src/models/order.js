/**
 * Order model — an active ticket tying a ghost patron to a recipe.
 */

export const OrderStatus = {
  PENDING: 'pending',   // placed, not yet started
  PREP: 'prep',         // being prepped
  COOKING: 'cooking',   // at a cook station
  READY: 'ready',       // plated and waiting for delivery
  SERVED: 'served',     // delivered successfully
  FAILED: 'failed',     // patience expired or rejected
};

export class Order {
  constructor({
    id,
    ghostId,
    recipeId,
    constraintType,
    patienceSeconds,
    tableNumber,
  }) {
    this.id = id;
    this.ghostId = ghostId;
    this.recipeId = recipeId;
    this.constraintType = constraintType;
    this.patienceRemaining = patienceSeconds;
    this.maxPatience = patienceSeconds;
    this.tableNumber = tableNumber;
    this.status = OrderStatus.PENDING;
    this.completedAt = null;
    this.tip = 0;
  }

  tick(deltaSeconds) {
    if (this.status === OrderStatus.PENDING || this.status === OrderStatus.PREP || this.status === OrderStatus.COOKING) {
      this.patienceRemaining = Math.max(0, this.patienceRemaining - deltaSeconds);
      if (this.patienceRemaining <= 0 && this.status !== OrderStatus.SERVED) {
        this.status = OrderStatus.FAILED;
      }
    }
  }

  markServed() {
    this.status = OrderStatus.SERVED;
    this.completedAt = Date.now();
    // Tip scales with how much patience remained
    this.tip = Math.floor((this.patienceRemaining / this.maxPatience) * 20);
  }

  isExpired() {
    return this.patienceRemaining <= 0;
  }

  patiencePercent() {
    return this.patienceRemaining / this.maxPatience;
  }
}
