/**
 * Recipe model.
 *
 * Defines a menu item: ingredients, required stations, cook steps, and which
 * ghost constraints it is compatible with.
 */

// Station types required for prep
export const StationType = {
  PREP: 'prep',
  GRILL: 'grill',
  FLAT_TOP: 'flat_top',
  FRYER: 'fryer',
  DRINK: 'drink',
  FRIDGE: 'fridge',
  SINK: 'sink',
  PLATING: 'plating',
};

export class Recipe {
  constructor({
    id,
    name,
    ingredients = [],        // ordered ingredient names
    stations = [],           // StationType[] required
    steps = [],              // { station, action, durationSeconds }
    cookTimeSeconds = 0,     // total cook time
    platingTimeSeconds = 5,
    compatibleConstraints = [], // ConstraintType[] that accept this recipe
    visual,
  }) {
    this.id = id;
    this.name = name;
    this.ingredients = ingredients;
    this.stations = stations;
    this.steps = steps;
    this.cookTimeSeconds = cookTimeSeconds;
    this.platingTimeSeconds = platingTimeSeconds;
    this.compatibleConstraints = compatibleConstraints;
    this.visual = visual;
  }

  totalTimeSeconds() {
    return this.steps.reduce((sum, s) => sum + (s.durationSeconds || 0), 0)
      + this.platingTimeSeconds;
  }

  acceptsConstraint(constraintType) {
    return this.compatibleConstraints.includes(constraintType);
  }
}

// Reference recipes from the design art
export const RecipePresets = {
  burger: new Recipe({
    id: 'burger',
    name: 'Late-Night Burger',
    ingredients: ['bun', 'patty', 'cheese', 'lettuce', 'tomato'],
    stations: [StationType.PREP, StationType.GRILL, StationType.PLATING],
    steps: [
      { station: StationType.PREP, action: 'assemble bun', durationSeconds: 3 },
      { station: StationType.GRILL, action: 'grill patty', durationSeconds: 10 },
      { station: StationType.PLATING, action: 'plate burger', durationSeconds: 4 },
    ],
    cookTimeSeconds: 10,
    platingTimeSeconds: 4,
    compatibleConstraints: [
      'no_blocking',
      'extra_spicy',
      'fast_decay',
      'silent_order',
      'double_portion',
    ],
    visual: 'assets/food/burger.png',
  }),
  pizza: new Recipe({
    id: 'pizza',
    name: 'Spectral Slice',
    ingredients: ['dough', 'sauce', 'cheese', 'toppings'],
    stations: [StationType.PREP, StationType.FLAT_TOP, StationType.PLATING],
    steps: [
      { station: StationType.PREP, action: 'stretch dough', durationSeconds: 5 },
      { station: StationType.FLAT_TOP, action: 'bake pizza', durationSeconds: 12 },
      { station: StationType.PLATING, action: 'slice & plate', durationSeconds: 3 },
    ],
    cookTimeSeconds: 12,
    platingTimeSeconds: 3,
    compatibleConstraints: [
      'no_blocking',
      'ingredient_order',
      'fast_decay',
      'double_portion',
    ],
    visual: 'assets/food/pizza.png',
  }),
  soda: new Recipe({
    id: 'soda',
    name: 'Phantom Fizz',
    ingredients: ['syrup', 'soda_water', 'ice'],
    stations: [StationType.DRINK, StationType.PLATING],
    steps: [
      { station: StationType.DRINK, action: 'dispense soda', durationSeconds: 4 },
      { station: StationType.PLATING, action: 'serve drink', durationSeconds: 2 },
    ],
    cookTimeSeconds: 4,
    platingTimeSeconds: 2,
    compatibleConstraints: [
      'no_blocking',
      'silent_order',
      'double_portion',
    ],
    visual: 'assets/food/soda.png',
  }),
  specialty_drink: new Recipe({
    id: 'specialty_drink',
    name: 'Glowing Elixir',
    ingredients: ['ectoplasm', 'moonberry', 'ice'],
    stations: [StationType.DRINK, StationType.PREP, StationType.PLATING],
    steps: [
      { station: StationType.PREP, action: 'mix elixir', durationSeconds: 6 },
      { station: StationType.DRINK, action: 'pour & glow', durationSeconds: 3 },
      { station: StationType.PLATING, action: 'garnish', durationSeconds: 2 },
    ],
    cookTimeSeconds: 6,
    platingTimeSeconds: 2,
    compatibleConstraints: [
      'ingredient_order',
      'fast_decay',
    ],
    visual: 'assets/food/specialty_drink.png',
  }),
  dessert: new Recipe({
    id: 'dessert',
    name: 'Midnight Soufflé',
    ingredients: ['soul_dust', 'cream', 'flame'],
    stations: [StationType.PREP, StationType.GRILL, StationType.PLATING],
    steps: [
      { station: StationType.PREP, action: 'fold soufflé', durationSeconds: 5 },
      { station: StationType.GRILL, action: 'brûlée top', durationSeconds: 8 },
      { station: StationType.PLATING, action: 'dust & serve', durationSeconds: 3 },
    ],
    cookTimeSeconds: 8,
    platingTimeSeconds: 3,
    compatibleConstraints: ['ingredient_order', 'double_portion'],
    visual: 'assets/food/dessert.png',
  }),
};
