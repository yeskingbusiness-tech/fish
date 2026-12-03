/**
 * Ghost patron model.
 *
 * Each supernatural customer has a unique behavioral constraint that changes
 * how their order must be taken, prepared, and delivered.
 */

// Behavioral constraint types
export const ConstraintType = {
  NO_BLOCKING: 'no_blocking',        // Ghost passes through counters; patience drains if blocked
  INGREDIENT_ORDER: 'ingredient_order', // Witch: ingredients must be added in exact sequence
  EXTRA_SPICY: 'extra_spicy',        // Demon: demands burnt/extra-spicy prep; standard cook fails
  FAST_DECAY: 'fast_decay',          // Mummy: patience drains faster than normal
  SILENT_ORDER: 'silent_order',      // Order ticket never appears; must memorize
  DOUBLE_PORTION: 'double_portion',  // Requires 2x servings before satisfied
};

export class Ghost {
  constructor({ id, name, type, constraintType, basePatience, preferredRecipes = [], visual }) {
    this.id = id;
    this.name = name;
    this.type = type; // 'ghost' | 'witch' | 'demon' | 'mummy' | ...
    this.constraintType = constraintType;
    this.basePatience = basePatience; // seconds
    this.preferredRecipes = preferredRecipes; // recipe IDs this ghost likes
    this.visual = visual; // path to character art / model reference
  }

  /** Patience for a new order from this ghost (can be modified by wave/difficulty). */
  patienceForOrder(difficultyMultiplier = 1) {
    return Math.max(1, Math.floor(this.basePatience * difficultyMultiplier));
  }

  /** Whether this ghost accepts a given recipe. */
  likesRecipe(recipeId) {
    return this.preferredRecipes.includes(recipeId);
  }
}

// Reference patrons from the design art
export const GhostPresets = {
  ghost: new Ghost({
    id: 'ghost-001',
    name: 'The Floater',
    type: 'ghost',
    constraintType: ConstraintType.NO_BLOCKING,
    basePatience: 90,
    preferredRecipes: ['burger', 'soda'],
    visual: 'assets/ghosts/ghost.png',
  }),
  witch: new Ghost({
    id: 'witch-001',
    name: 'Madame Crust',
    type: 'witch',
    constraintType: ConstraintType.INGREDIENT_ORDER,
    basePatience: 110,
    preferredRecipes: ['pizza', 'specialty_drink'],
    visual: 'assets/ghosts/witch.png',
  }),
  demon: new Ghost({
    id: 'demon-001',
    name: 'Ember',
    type: 'demon',
    constraintType: ConstraintType.EXTRA_SPICY,
    basePatience: 80,
    preferredRecipes: ['burger', 'pizza'],
    visual: 'assets/ghosts/demon.png',
  }),
  mummy: new Ghost({
    id: 'mummy-001',
    name: 'Wrapstar',
    type: 'mummy',
    constraintType: ConstraintType.FAST_DECAY,
    basePatience: 60,
    preferredRecipes: ['specialty_drink', 'dessert'],
    visual: 'assets/ghosts/mummy.png',
  }),
};
