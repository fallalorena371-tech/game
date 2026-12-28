import * as THREE from 'three';
import { HanamoriMaterialSet } from '../HanamoriMaterials';
import {
  ZoneBuilderContext,
  addBench,
  addEntranceDoorway,
  addGroundPlane,
  addPlanter,
  addStreetLamp,
  addTree,
  addWindowGrid,
} from './WorldPropHelpers';

/**
 * Construye la Franja Norte de Hanamori (Z: -34 a -2 m):
 * 1. Distrito ferroviario (X: -52.5 a -27.5 m · 25 x 32 m)
 * 2. Zona escolar (X: -27.5 a +22.5 m · 50 x 32 m)
 * 3. Zona natural y parques (X: +22.5 a +52.5 m · 30 x 32 m)
 */
export function buildNorthZones(
  ctx: ZoneBuilderContext,
  mats: HanamoriMaterialSet
): void {
  // =========================================================================
  // 4. DISTRITO FERROVIARIO (25 × 32 m = 800 m², X: -52.5..-27.5, Z: -34..-2)
  // =========================================================================
  addGroundPlane(ctx, -40, -13, 25, 22, 0.01, mats.sidewalk); // Plazoleta frontal
  addGroundPlane(ctx, -40, -29, 25, 10, 0.0, mats.railBallast); // Corredor de vías

  // Vías del tren dentro de la estación (Z = -31.5)
  const railGeo = ctx.trackGeo(new THREE.BoxGeometry(25, 0.12, 0.12));
  const railN = new THREE.Mesh(railGeo, mats.railSteel);
  railN.position.set(-40, 0.1, -32.2);
  const railS = new THREE.Mesh(railGeo, mats.railSteel);
  railS.position.set(-40, 0.1, -30.8);
  ctx.group.add(railN, railS);

  const tieGeo = ctx.trackGeo(new THREE.BoxGeometry(0.28, 0.08, 2.2));
  for (let tx = -51.5; tx <= -28.5; tx += 1.2) {
    const tie = new THREE.Mesh(tieGeo, mats.wood);
    tie.position.set(tx, 0.05, -31.5);
    ctx.group.add(tie);
  }

  // Andén cubierto (Z = -27.5)
  const platformGroup = new THREE.Group();
  platformGroup.position.set(-40, 0, -27.5);
  const platformDeck = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(22, 0.42, 4.4)),
    mats.platformConcrete
  );
  platformDeck.position.y = 0.21;
  platformDeck.receiveShadow = true;
  platformDeck.castShadow = true;

  const safetyLine = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(21.6, 0.02, 0.25)),
    mats.platformSafetyLine
  );
  safetyLine.position.set(0, 0.43, -1.9);

  const canopyRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(22.4, 0.2, 4.8)),
    mats.stationRoof
  );
  canopyRoof.position.set(0, 3.4, 0);
  canopyRoof.castShadow = true;

  const postGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 3.0, 10));
  [-8.5, -3, 3, 8.5].forEach((px) => {
    const post = new THREE.Mesh(postGeo, mats.darkMetal);
    post.position.set(px, 1.9, 0.6);
    post.castShadow = true;
    platformGroup.add(post);
  });

  // Baranda de seguridad del andén
  const railGuard = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(21.8, 0.9, 0.12)),
    mats.darkMetal
  );
  railGuard.position.set(0, 0.85, -2.05);
  platformGroup.add(platformDeck, safetyLine, canopyRoof, railGuard);
  ctx.group.add(platformGroup);

  ctx.colliders.push({
    id: 'rail-platform-barrier',
    minX: -51.5,
    maxX: -28.5,
    minY: 0,
    maxY: 3.5,
    minZ: -34,
    maxZ: -25.2,
    blocksCamera: false,
  });

  // Edificio de la Estación Hanamori (2 pisos exteriores, fachada completa hacia +Z)
  const station = new THREE.Group();
  station.position.set(-40, 0, -19.5);

  const stationBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(15, 6.2, 7.6)),
    mats.stationWall
  );
  stationBody.position.y = 3.1;
  stationBody.castShadow = true;
  stationBody.receiveShadow = true;

  const stationRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(15.8, 0.5, 8.4)),
    mats.stationRoof
  );
  stationRoof.position.y = 6.45;
  stationRoof.castShadow = true;

  const stationSign = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(5.6, 0.9, 0.25)),
    mats.stationRoof
  );
  stationSign.position.set(0, 4.1, 3.9);

  const stationClock = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 16)),
    mats.schoolTrimWhite
  );
  stationClock.rotation.x = Math.PI / 2;
  stationClock.position.set(0, 5.4, 3.85);

  station.add(stationBody, stationRoof, stationSign, stationClock);
  addEntranceDoorway(station, ctx, mats, 0, 3.8, 3.6, 2.5, 1, mats.stationRoof);
  addWindowGrid(station, ctx, mats, 4, 1, 11.4, 4.8, 2.2, 3.82, 1.8, 1.2);
  addWindowGrid(station, ctx, mats, 2, 1, 11.4, 1.9, 2.2, 3.82, 2.2, 1.5);
  ctx.group.add(station);

  ctx.colliders.push({
    id: 'rail-station-building',
    minX: -47.6,
    maxX: -32.4,
    minY: 0,
    maxY: 6.7,
    minZ: -23.4,
    maxZ: -15.6,
    blocksCamera: true,
  });

  // Mobiliario de la plaza de la estación
  addBench(ctx, mats, 'rail-bench-1', -47.2, -12.5, 0);
  addBench(ctx, mats, 'rail-bench-2', -32.8, -12.5, 0);
  addPlanter(ctx, mats, 'rail-planter-1', -48.5, -7.2);
  addPlanter(ctx, mats, 'rail-planter-2', -31.5, -7.2);
  addStreetLamp(ctx, mats, 'rail-lamp-1', -44.2, -5.0);
  addStreetLamp(ctx, mats, 'rail-lamp-2', -35.8, -5.0);

  // =========================================================================
  // 3. ZONA ESCOLAR (50 × 32 m = 1,600 m², X: -27.5..+22.5, Z: -34..-2)
  // =========================================================================
  addGroundPlane(ctx, -2.5, -18, 50, 32, 0.008, mats.grass);
  // Patio pavimentado frontal y paseo central de acceso con cerezos (sin solapamiento Z-fighting)
  addGroundPlane(ctx, -2.5, -8.75, 12, 13.5, 0.018, mats.schoolCourtyard);
  addGroundPlane(ctx, -2.5, -18.5, 42, 6, 0.018, mats.schoolCourtyard);

  // Muro perimetral bajo de la escuela con gran portal de entrada abierta (X: -6.5 a +1.5)
  const buildSchoolFence = (id: string, x: number, z: number, w: number, d: number) => {
    const wall = new THREE.Group();
    const base = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(w, 1.15, d)),
      mats.schoolWallPink
    );
    base.position.y = 0.575;
    base.castShadow = true;
    base.receiveShadow = true;
    const cap = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(w + 0.06, 0.14, d + 0.06)),
      mats.schoolTrimWhite
    );
    cap.position.y = 1.22;
    wall.add(base, cap);
    wall.position.set(x, 0, z);
    ctx.group.add(wall);

    ctx.colliders.push({
      id,
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: 0,
      maxY: 1.3,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      blocksCamera: false,
    });
  };

  buildSchoolFence('school-fence-sw', -16.8, -2.35, 19.6, 0.45);
  buildSchoolFence('school-fence-se', 11.8, -2.35, 19.6, 0.45);

  // Pilares del portal escolar (dejan paso libre de 7.5 m en el centro)
  [-6.4, 1.4].forEach((gx, idx) => {
    const pillar = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.7, 2.2, 0.7)),
      mats.schoolTrimWhite
    );
    pillar.position.set(gx, 1.1, -2.35);
    pillar.castShadow = true;
    ctx.group.add(pillar);
    ctx.colliders.push({
      id: `school-gate-pillar-${idx}`,
      minX: gx - 0.36,
      maxX: gx + 0.36,
      minY: 0,
      maxY: 2.2,
      minZ: -2.7,
      maxZ: -2.0,
      blocksCamera: false,
    });
  });

  // Edificio escolar japonés de 3 pisos con paleta oficial confirmada
  const school = new THREE.Group();
  school.position.set(-2.5, 0, -26.5);

  // Cuerpo principal de 3 pisos (paredes rosa pastel muy claro + acabados blancos)
  const schoolMain = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(36, 10.5, 11.6)),
    mats.schoolWallPink
  );
  schoolMain.position.y = 5.25;
  schoolMain.castShadow = true;
  schoolMain.receiveShadow = true;

  // Cornisa y pretil de azotea blanco limpio
  const roofSlab = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(36.8, 0.45, 12.2)),
    mats.schoolTrimWhite
  );
  roofSlab.position.y = 10.72;
  roofSlab.castShadow = true;

  const roofParapet = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(36.4, 0.85, 11.8)),
    mats.schoolWallPink
  );
  roofParapet.position.y = 11.35;

  // Volumen central de escaleras/vestíbulo sobresaliente
  const centerBay = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(8.6, 11.4, 1.6)),
    mats.schoolWallPink
  );
  centerBay.position.set(0, 5.7, 6.1);
  centerBay.castShadow = true;

  // Piso interior visible en el umbral de entrada: amarillo plátano pálido confirmado
  const entryFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(6.8, 0.08, 2.2)),
    mats.schoolFloorYellow
  );
  entryFloor.position.set(0, 0.04, 6.8);
  entryFloor.receiveShadow = true;

  // Reloj escolar sobre la entrada
  const schoolClock = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 20)),
    mats.schoolTrimWhite
  );
  schoolClock.rotation.x = Math.PI / 2;
  schoolClock.position.set(0, 9.2, 6.95);

  // Detalle madera natural en base de vestíbulo
  const woodAccent = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(6.4, 0.3, 0.2)),
    mats.schoolWood
  );
  woodAccent.position.set(0, 3.35, 6.95);

  school.add(schoolMain, roofSlab, roofParapet, centerBay, entryFloor, schoolClock, woodAccent);
  addEntranceDoorway(school, ctx, mats, 0, 6.9, 4.4, 2.7, 1, mats.schoolTrimWhite);

  // Ventanas de 3 pisos en alas izquierda y derecha
  const addWingWindows = (offsetX: number) => {
    const wing = new THREE.Group();
    wing.position.x = offsetX;
    addWindowGrid(wing, ctx, mats, 5, 3, 10.8, 2.1, 3.2, 5.82, 1.75, 1.45);
    school.add(wing);
  };
  addWingWindows(-11.4);
  addWingWindows(11.4);
  // Ventanas pisos 2 y 3 del bloque central
  addWindowGrid(school, ctx, mats, 3, 2, 5.2, 5.3, 3.2, 6.92, 1.35, 1.35);

  ctx.group.add(school);

  ctx.colliders.push({
    id: 'school-building',
    minX: -20.6,
    maxX: 15.6,
    minY: 0,
    maxY: 11.8,
    minZ: -32.6,
    maxZ: -19.5,
    blocksCamera: true,
  });

  // Paseo de cerezos frente a la escuela (como la imagen de referencia del patio escolar)
  [-7.2, -13.2].forEach((sz, idx) => {
    addTree(ctx, mats, `school-sakura-l-${idx}`, -9.2, sz, true, 1.05);
    addTree(ctx, mats, `school-sakura-r-${idx}`, 4.2, sz, true, 1.05);
  });
  addTree(ctx, mats, 'school-sakura-w', -23.5, -14.0, true, 1.0);
  addTree(ctx, mats, 'school-sakura-e', 18.5, -14.0, true, 1.0);

  // Bancas y farolas del patio escolar
  addBench(ctx, mats, 'school-bench-1', -6.8, -8.5, Math.PI / 2);
  addBench(ctx, mats, 'school-bench-2', 1.8, -8.5, -Math.PI / 2);
  addBench(ctx, mats, 'school-bench-3', -15.5, -17.0, 0);
  addBench(ctx, mats, 'school-bench-4', 10.5, -17.0, 0);
  addStreetLamp(ctx, mats, 'school-lamp-1', -6.6, -4.5);
  addStreetLamp(ctx, mats, 'school-lamp-2', 1.6, -4.5);

  // =========================================================================
  // 5. ZONA NATURAL Y PARQUES (30 × 32 m = 960 m², X: +22.5..+52.5, Z: -34..-2)
  // =========================================================================
  addGroundPlane(ctx, 37.5, -18, 30, 32, 0.008, mats.grass);
  // Senderos peatonales del parque conectando al Paseo Central y Zona Escolar (sin solapamiento Z-fighting)
  addGroundPlane(ctx, 37.5, -7.65, 3.8, 11.3, 0.016, mats.sidewalk);
  addGroundPlane(ctx, 32.5, -15, 20, 3.4, 0.016, mats.sidewalk);

  // Estanque natural con borde de piedra y mirador de madera
  const pondGroup = new THREE.Group();
  pondGroup.position.set(39.5, 0, -23.5);
  const pondRim = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(5.1, 5.4, 0.22, 24)),
    mats.stone
  );
  pondRim.position.y = 0.11;
  pondRim.receiveShadow = true;

  const pondWater = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(4.5, 4.5, 0.16, 24)),
    mats.water
  );
  pondWater.position.y = 0.16;

  const dock = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.2, 0.18, 2.2)),
    mats.wood
  );
  dock.position.set(-3.2, 0.25, 3.4);
  dock.castShadow = true;
  dock.receiveShadow = true;

  pondGroup.add(pondRim, pondWater, dock);
  ctx.group.add(pondGroup);

  ctx.colliders.push({
    id: 'nature-pond',
    minX: 34.7,
    maxX: 44.3,
    minY: 0,
    maxY: 0.6,
    minZ: -28.3,
    maxZ: -18.7,
    blocksCamera: false,
  });

  // Árboles, jardineras, bancas y farolas del parque
  addTree(ctx, mats, 'park-tree-1', 26.5, -28.5, true, 1.15);
  addTree(ctx, mats, 'park-tree-2', 48.0, -28.5, false, 1.15);
  addTree(ctx, mats, 'park-tree-3', 48.5, -14.5, true, 1.05);
  addTree(ctx, mats, 'park-tree-4', 27.5, -7.5, false, 1.0);
  addTree(ctx, mats, 'park-tree-5', 46.5, -6.5, false, 1.1);

  addBench(ctx, mats, 'park-bench-1', 33.8, -11.5, Math.PI / 2);
  addBench(ctx, mats, 'park-bench-2', 41.2, -11.5, -Math.PI / 2);
  addPlanter(ctx, mats, 'park-planter-1', 33.5, -4.5);
  addPlanter(ctx, mats, 'park-planter-2', 41.5, -4.5);
  addStreetLamp(ctx, mats, 'park-lamp-1', 35.0, -7.0);
  addStreetLamp(ctx, mats, 'park-lamp-2', 40.0, -16.5);
}
