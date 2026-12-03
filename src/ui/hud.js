/**
 * Minimal HUD — clean, not overwhelming. Updated by game state.
 */

export class Hud {
  constructor() {
    this.el = document.getElementById('hud');
    this.customersEl = document.getElementById('hudCustomers');
    this.timerEl = document.getElementById('hudTimer');
    this.reviewsEl = document.getElementById('hudReviews');
    this.ratingEl = document.getElementById('hudRating');
    this.ticketsEl = document.getElementById('order-tickets');
    this.heldEl = document.getElementById('heldHint');
    this.constraintLabels = {
      no_blocking: 'No blocking',
      ingredient_order: 'Exact ingredient order',
      extra_spicy: 'Extra spicy / burnt',
      fast_decay: 'Fast patience decay',
      silent_order: 'Silent order (memorize)',
      double_portion: 'Double portion',
    };
  }

  update(state) {
    if (!this.customersEl || !this.timerEl || !this.ticketsEl) return;
    this.customersEl.textContent = `${state.servedCount} / 12`;
    this.timerEl.textContent = this.formatTime(Math.max(0, state.waveTimer));
    this.reviewsEl.textContent = state.reviews;
    const rating = state.reviews ? Math.round((state.ratingSum / state.reviews + 1) / 2 * 100) : 0;
    this.ratingEl.textContent = `${rating}%`;

    // Held item
    if (state.holding) {
      const recipe = state.RECIPES[state.holding.recipeId];
      const name = recipe ? recipe.name :
        (state.holding.type === 'ingredient' ? 'Ingredient' : 'Plate');
      const label = state.holding.type === 'plate' ? `Plate: ${name}` : name;
      this.heldEl.textContent = label;
      this.heldEl.style.display = 'block';
    } else {
      this.heldEl.style.display = 'none';
    }

    // Order tickets
    this.ticketsEl.innerHTML = '';
    state.orders.forEach(order => {
      const ghostEnt = state.ghosts.find(g => g.id === order.ghostId);
      const recipe = state.RECIPES[order.recipeId];
      const pct = order.patienceRemaining / order.maxPatience;
      const isWarning = pct < 0.5;
      const isDanger = pct < 0.25;
      const t = document.createElement('div');
      t.className = 'ticket';
      t.innerHTML = `
        <div class="ticket-header"><span>TABLE ${order.tableNumber}</span><span>#${order.id.slice(-4)}</span></div>
        <div class="ticket-name">${ghostEnt ? ghostEnt.def.name : 'Guest'}</div>
        <div class="ticket-food">${recipe ? recipe.name : '???'}</div>
        <div class="ticket-constraint">${this.constraintLabels[order.constraint]}</div>
        <div class="patience-bar"><div class="patience-fill ${isDanger ? 'danger' : isWarning ? 'warning' : ''}" style="width:${Math.max(0, pct * 100)}%"></div></div>
      `;
      this.ticketsEl.appendChild(t);
    });
  }

  formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }

  showOverlay(html) {
    const overlay = document.getElementById('overlay');
    overlay.innerHTML = html;
    overlay.classList.remove('hidden');
  }

  hideOverlay() {
    document.getElementById('overlay').classList.add('hidden');
  }
}
