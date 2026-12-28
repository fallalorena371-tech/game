import * as THREE from 'three';
import { BoxCollider } from './WorldConfig';
import { createHanamoriMaterials } from './HanamoriMaterials';
import { buildExteriorBackdrop } from './ExteriorBackdrop';
import { buildNorthZones } from './zones/buildNorthZones';
import { buildCentralAndSouthZones } from './zones/buildCentralAndSouthZones';
import { ZoneBuilderContext } from './zones/WorldPropHelpers';

export interface HanamoriWorldResult {
  group: THREE.Group;
  colliders: BoxCollider[];
  dispose: () => void;
}

/**
 * Construye el mundo 3D completo de Hanamori (105 × 68 m = 7,140 m²)
 * con sus 6 zonas principales, el Paseo Peatonal Central y el paisaje exterior decorativo.
 */
export function buildHanamoriWorld(maxAnisotropy: number): HanamoriWorldResult {
  const group = new THREE.Group();
  group.name = 'HanamoriWorld';

  const mats = createHanamoriMaterials(maxAnisotropy);
  const geometries: THREE.BufferGeometry[] = [];
  const colliders: BoxCollider[] = [];

  const ctx: ZoneBuilderContext = {
    group,
    colliders,
    trackGeo: <T extends THREE.BufferGeometry>(geo: T): T => {
      geometries.push(geo);
      return geo;
    },
  };

  // Construcción de las 6 zonas aprobadas + paseo central dentro de 105 × 68 m
  buildNorthZones(ctx, mats);
  buildCentralAndSouthZones(ctx, mats);

  // Paisaje exterior decorativo (no jugable)
  const backdrop = buildExteriorBackdrop(mats);
  group.add(backdrop.group);

  return {
    group,
    colliders,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      backdrop.dispose();
      mats.dispose();
    },
  };
}
