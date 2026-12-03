/**
 * KitchenLayout model — station arrangement for a wave, plus the
 * transformation that occurs between waves (rotate / swap / split).
 */

export const TransformationType = {
  ROTATE: 'rotate',   // kitchen rotates; stations move to new cardinal positions
  SWAP: 'swap',       // two zones exchange places
  SPLIT: 'split',     // kitchen divides into isolated zones
};

export class StationPlacement {
  constructor({ stationId, type, x, y, zone = 'main' }) {
    this.stationId = stationId;
    this.type = type;
    this.x = x;
    this.y = y;
    this.zone = zone; // which zone after a split
  }
}

export class KitchenLayout {
  constructor({ id, waveNumber, stations = [], transformationToNext }) {
    this.id = id;
    this.waveNumber = waveNumber;
    this.stations = stations; // StationPlacement[]
    this.transformationToNext = transformationToNext; // TransformationType | null
  }

  /** Get stations in a specific zone (useful for SPLIT layouts). */
  stationsInZone(zone) {
    return this.stations.filter((s) => s.zone === zone);
  }

  /** Apply a transformation to produce the next layout's placements. */
  transform(transformation, width = 10, height = 6) {
    const next = [...this.stations];

    switch (transformation) {
      case TransformationType.ROTATE:
        // Rotate positions 90° clockwise around center
        return next.map((s) => ({
          ...s,
          x: height - 1 - s.y,
          y: s.x,
        }));
      case TransformationType.SWAP:
        // Swap left and right halves
        return next.map((s) => ({
          ...s,
          x: s.x < width / 2 ? s.x + width / 2 : s.x - width / 2,
        }));
      case TransformationType.SPLIT:
        // Assign zones: left half = 'a', right half = 'b'
        return next.map((s) => ({
          ...s,
          zone: s.x < width / 2 ? 'a' : 'b',
        }));
      default:
        return next;
    }
  }
}
