/**
 * Configuración espacial oficial de Hanamori (Etapa 2 aprobada).
 * Dimensiones jugables exactas: 105 m (Oeste-Este) × 68 m (Norte-Sur) = 7,140 m².
 * Orientación: Norte (-Z), Sur (+Z), Oeste (-X), Este (+X).
 */

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  blocksCamera?: boolean;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ZoneRegion {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  dimensionsLabel: string;
}

export const HANAMORI_SPEC = {
  widthMeters: 105,
  depthMeters: 68,
  totalAreaSqMeters: 7140,
} as const;

export const HANAMORI_BOUNDS: WorldBounds = {
  minX: -52.5,
  maxX: 52.5,
  minZ: -34,
  maxZ: 34,
};

/**
 * Convierte coordenadas del plano aprobado (X: 0..105, Z: 0..68) a coordenadas 3D centradas.
 */
export function planToWorldX(planX: number): number {
  return planX - 52.5;
}

export function planToWorldZ(planZ: number): number {
  return planZ - 34;
}

/**
 * Las 6 zonas aprobadas + Paseo Peatonal Central (suma exacta = 7,140 m²).
 */
export const HANAMORI_ZONES: ZoneRegion[] = [
  {
    id: 'rail',
    name: 'Distrito ferroviario',
    minX: -52.5,
    maxX: -27.5,
    minZ: -34,
    maxZ: -2,
    dimensionsLabel: '25 × 32 m · 800 m²',
  },
  {
    id: 'school',
    name: 'Zona escolar',
    minX: -27.5,
    maxX: 22.5,
    minZ: -34,
    maxZ: -2,
    dimensionsLabel: '50 × 32 m · 1,600 m²',
  },
  {
    id: 'nature',
    name: 'Zona natural y parques',
    minX: 22.5,
    maxX: 52.5,
    minZ: -34,
    maxZ: -2,
    dimensionsLabel: '30 × 32 m · 960 m²',
  },
  {
    id: 'promenade',
    name: 'Paseo peatonal central',
    minX: -52.5,
    maxX: 52.5,
    minZ: -2,
    maxZ: 2,
    dimensionsLabel: '105 × 4 m · 420 m²',
  },
  {
    id: 'commercial',
    name: 'Centro comercial',
    minX: -52.5,
    maxX: -17.5,
    minZ: 2,
    maxZ: 34,
    dimensionsLabel: '35 × 32 m · 1,120 m²',
  },
  {
    id: 'entertainment',
    name: 'Distrito de entretenimiento',
    minX: -17.5,
    maxX: 14.5,
    minZ: 2,
    maxZ: 34,
    dimensionsLabel: '32 × 32 m · 1,024 m²',
  },
  {
    id: 'residential',
    name: 'Distrito residencial',
    minX: 14.5,
    maxX: 52.5,
    minZ: 2,
    maxZ: 34,
    dimensionsLabel: '38 × 32 m · 1,216 m²',
  },
];

export function getZoneAtPosition(x: number, z: number): ZoneRegion | null {
  for (let i = 0; i < HANAMORI_ZONES.length; i++) {
    const zone = HANAMORI_ZONES[i];
    if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
      return zone;
    }
  }
  return null;
}

export type QualityPreset = 'low' | 'medium' | 'high';
