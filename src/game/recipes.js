/**
 * Recipe definitions — menu items with cook requirements and constraints.
 */

export const STATION_TYPE = {
  PREP: 'prep',
  GRILL: 'grill',
  FRYER: 'fryer',
  DRINK: 'drink',
  PLATE: 'plate',
};

export const CONSTRAINT = {
  NO_BLOCKING: 'no_blocking',
  INGREDIENT_ORDER: 'ingredient_order',
  EXTRA_SPICY: 'extra_spicy',
  FAST_DECAY: 'fast_decay',
  SILENT_ORDER: 'silent_order',
  DOUBLE_PORTION: 'double_portion',
};

export const RECIPES = {
  burger: {
    id: 'burger', name: 'Late-Night Burger', color: 0xef4444, label: 'BURGER',
    stations: [STATION_TYPE.PREP, STATION_TYPE.GRILL, STATION_TYPE.PLATE],
    cookTime: 8, basePrice: 12,
    compatible: ['no_blocking', 'extra_spicy', 'fast_decay', 'silent_order', 'double_portion'],
  },
  pizza: {
    id: 'pizza', name: 'Spectral Slice', color: 0xf59e0b, label: 'PIZZA',
    stations: [STATION_TYPE.PREP, STATION_TYPE.GRILL, STATION_TYPE.PLATE],
    cookTime: 10, basePrice: 14,
    compatible: ['no_blocking', 'ingredient_order', 'fast_decay', 'double_portion'],
  },
  soda: {
    id: 'soda', name: 'Phantom Fizz', color: 0x06b6d4, label: 'SODA',
    stations: [STATION_TYPE.DRINK, STATION_TYPE.PLATE],
    cookTime: 4, basePrice: 6,
    compatible: ['no_blocking', 'silent_order', 'double_portion'],
  },
  elixir: {
    id: 'elixir', name: 'Glowing Elixir', color: 0xa78bfa, label: 'ELIXIR',
    stations: [STATION_TYPE.PREP, STATION_TYPE.DRINK, STATION_TYPE.PLATE],
    cookTime: 6, basePrice: 10,
    compatible: ['ingredient_order', 'fast_decay'],
  },
  dessert: {
    id: 'dessert', name: 'Midnight Soufflé', color: 0xfacc15, label: 'SOUFFLÉ',
    stations: [STATION_TYPE.PREP, STATION_TYPE.GRILL, STATION_TYPE.PLATE],
    cookTime: 9, basePrice: 16,
    compatible: ['ingredient_order', 'double_portion'],
  },
};

export const CONSTRAINT_LABELS = {
  no_blocking: 'No blocking',
  ingredient_order: 'Exact ingredient order',
  extra_spicy: 'Extra spicy / burnt',
  fast_decay: 'Fast patience decay',
  silent_order: 'Silent order (memorize)',
  double_portion: 'Double portion',
};
