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
 * Construye la Franja Central (Paseo Peatonal 105 × 4 m) y la Franja Sur (Z: +2 a +34 m):
 * - Centro comercial (X: -52.5 a -17.5 · 35 × 32 m = 1,120 m²)
 * - Distrito de entretenimiento (X: -17.5 a +14.5 · 32 × 32 m = 1,024 m²)
 * - Distrito residencial (X: +14.5 a +52.5 · 38 × 32 m = 1,216 m²)
 */
export function buildCentralAndSouthZones(
  ctx: ZoneBuilderContext,
  mats: HanamoriMaterialSet
): void {
  // =========================================================================
  // PASEO PEATONAL CENTRAL (105 × 4 m = 420 m², X: -52.5..+52.5, Z: -2..+2)
  // =========================================================================
  addGroundPlane(ctx, 0, 0, 105, 4, 0.02, mats.promenadeTile);

  // Pasos peatonales pintados en las conexiones principales
  [-40, -2.5, 37.5].forEach((cx) => {
    const cross = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(5.5, 3.6)),
      mats.crosswalk
    );
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(cx, 0.028, 0);
    cross.receiveShadow = true;
    ctx.group.add(cross);
  });

  // Farolas y bancas espaciadas dejando el paso central libre
  [-46, -24, -12, 8, 22, 46].forEach((lx, idx) => {
    addStreetLamp(ctx, mats, `prom-lamp-${idx}`, lx, 1.72);
  });
  addBench(ctx, mats, 'prom-bench-1', -18, -1.55, 0);
  addBench(ctx, mats, 'prom-bench-2', 14, -1.55, 0);
  addPlanter(ctx, mats, 'prom-planter-1', -30, 1.55, 1.1, 0.7);
  addPlanter(ctx, mats, 'prom-planter-2', 28, -1.55, 1.1, 0.7);

  // =========================================================================
  // 1. CENTRO COMERCIAL (35 × 32 m = 1,120 m², X: -52.5..-17.5, Z: +2..+34)
  // =========================================================================
  addGroundPlane(ctx, -35, 18, 35, 32, 0.012, mats.sidewalk);

  // Edificio Centro Comercial (2 pisos, 18 × 14 m en X: -40.5, Z: +12.5)
  const mall = new THREE.Group();
  mall.position.set(-40.5, 0, 12.5);

  const mallBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(18, 7.4, 14)),
    mats.commercialCream
  );
  mallBody.position.y = 3.7;
  mallBody.castShadow = true;
  mallBody.receiveShadow = true;

  const mallBand = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(18.3, 0.45, 14.3)),
    mats.commercialAccent
  );
  mallBand.position.y = 3.85;

  const mallRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(18.5, 0.5, 14.5)),
    mats.schoolTrimWhite
  );
  mallRoof.position.y = 7.65;
  mallRoof.castShadow = true;

  const mallSignBoard = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(8.5, 1.1, 0.35)),
    mats.commercialAccent
  );
  mallSignBoard.position.set(0, 8.4, -6.9);

  mall.add(mallBody, mallBand, mallRoof, mallSignBoard);
  // Entrada norte hacia Paseo Central
  addEntranceDoorway(mall, ctx, mats, 0, -7.0, 4.2, 2.6, -1, mats.commercialAccent);
  addWindowGrid(mall, ctx, mats, 5, 1, 13.5, 5.4, 2.5, -7.02, 2.0, 1.7);
  addWindowGrid(mall, ctx, mats, 2, 1, 12.5, 2.0, 2.5, -7.02, 2.6, 1.8);
  // Escaparates orientados al este (+X)
  addWindowGrid(mall, ctx, mats, 4, 2, 10.2, 2.0, 3.3, 9.02, 1.9, 1.6, Math.PI / 2);
  ctx.group.add(mall);

  ctx.colliders.push({
    id: 'commercial-mall',
    minX: -49.6,
    maxX: -31.4,
    minY: 0,
    maxY: 8.6,
    minZ: 5.4,
    maxZ: 19.6,
    blocksCamera: true,
  });

  // Supermercado / Konbini (10 × 10 m en X: -24.5, Z: +11)
  const konbini = new THREE.Group();
  konbini.position.set(-24.5, 0, 11);

  const konbiniBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(10, 4.2, 10)),
    mats.modernWall
  );
  konbiniBody.position.y = 2.1;
  konbiniBody.castShadow = true;
  konbiniBody.receiveShadow = true;

  const konbiniSign = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(10.3, 0.75, 10.3)),
    mats.konbiniTeal
  );
  konbiniSign.position.y = 3.95;

  konbini.add(konbiniBody, konbiniSign);
  addEntranceDoorway(konbini, ctx, mats, 0, -5.0, 2.8, 2.3, -1, mats.konbiniTeal);
  addWindowGrid(konbini, ctx, mats, 2, 1, 6.8, 1.7, 2.0, -5.02, 1.8, 1.6);
  ctx.group.add(konbini);

  ctx.colliders.push({
    id: 'commercial-konbini',
    minX: -29.6,
    maxX: -19.4,
    minY: 0,
    maxY: 4.5,
    minZ: 5.9,
    maxZ: 16.1,
    blocksCamera: true,
  });

  // Locales de ropa y accesorios (fila sur del centro comercial, X: -38.5, Z: +27)
  const boutiques = new THREE.Group();
  boutiques.position.set(-38.5, 0, 27);

  const boutBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(22, 4.4, 7.4)),
    mats.schoolWallPink
  );
  boutBody.position.y = 2.2;
  boutBody.castShadow = true;
  boutBody.receiveShadow = true;

  const boutTrim = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(22.4, 0.36, 7.8)),
    mats.schoolTrimWhite
  );
  boutTrim.position.y = 4.55;

  boutiques.add(boutBody, boutTrim);
  [-7.2, 0, 7.2].forEach((bx) => {
    addEntranceDoorway(boutiques, ctx, mats, bx, -3.7, 2.2, 2.2, -1, mats.cafeAwning);
  });
  addWindowGrid(boutiques, ctx, mats, 2, 1, 7.2, 1.7, 2.0, -3.72, 2.6, 1.6);
  addWindowGrid(boutiques, ctx, mats, 2, 1, 19.4, 1.7, 2.0, -3.72, 1.4, 1.6);
  ctx.group.add(boutiques);

  ctx.colliders.push({
    id: 'commercial-boutiques',
    minX: -49.6,
    maxX: -27.4,
    minY: 0,
    maxY: 4.8,
    minZ: 23.2,
    maxZ: 30.8,
    blocksCamera: true,
  });

  addBench(ctx, mats, 'comm-bench-1', -30.5, 21.5, 0);
  addPlanter(ctx, mats, 'comm-planter-1', -46.5, 3.8);
  addPlanter(ctx, mats, 'comm-planter-2', -20.5, 22.0);
  addStreetLamp(ctx, mats, 'comm-lamp-1', -30.0, 12.0);

  // =========================================================================
  // 6. DISTRITO DE ENTRETENIMIENTO (32 × 32 m = 1,024 m², X: -17.5..+14.5, Z: +2..+34)
  // =========================================================================
  addGroundPlane(ctx, -1.5, 18, 32, 32, 0.012, mats.schoolCourtyard);

  // Cafetería (10 × 9 m en X: -9.5, Z: +9.5) + terraza exterior
  const cafe = new THREE.Group();
  cafe.position.set(-9.5, 0, 9.5);

  const cafeBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(10, 4.6, 9)),
    mats.commercialCream
  );
  cafeBody.position.y = 2.3;
  cafeBody.castShadow = true;
  cafeBody.receiveShadow = true;

  const cafeRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(10.5, 0.4, 9.5)),
    mats.wood
  );
  cafeRoof.position.y = 4.8;
  cafeRoof.castShadow = true;

  cafe.add(cafeBody, cafeRoof);
  addEntranceDoorway(cafe, ctx, mats, 0, -4.5, 2.6, 2.3, -1, mats.cafeAwning);
  addWindowGrid(cafe, ctx, mats, 2, 1, 6.6, 1.7, 2.0, -4.52, 2.0, 1.6);
  ctx.group.add(cafe);

  ctx.colliders.push({
    id: 'ent-cafe',
    minX: -14.6,
    maxX: -4.4,
    minY: 0,
    maxY: 5.0,
    minZ: 4.9,
    maxZ: 14.1,
    blocksCamera: true,
  });

  // Mesas de terraza de cafetería
  [-12.2, -6.8].forEach((tx, idx) => {
    const table = new THREE.Group();
    const top = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 12)),
      mats.schoolTrimWhite
    );
    top.position.y = 0.74;
    const leg = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.06, 0.14, 0.72, 8)),
      mats.darkMetal
    );
    leg.position.y = 0.36;
    table.add(top, leg);
    table.position.set(tx, 0, 15.8);
    ctx.group.add(table);

    ctx.colliders.push({
      id: `cafe-table-${idx}`,
      minX: tx - 0.6,
      maxX: tx + 0.6,
      minY: 0,
      maxY: 0.8,
      minZ: 15.2,
      maxZ: 16.4,
      blocksCamera: false,
    });
  });

  // Restaurante (11 × 10 m en X: +5.5, Z: +10)
  const restaurant = new THREE.Group();
  restaurant.position.set(5.5, 0, 10);

  const restBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(11, 4.4, 10)),
    mats.tradPlaster
  );
  restBody.position.y = 2.2;
  restBody.castShadow = true;
  restBody.receiveShadow = true;

  const restRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(11.8, 0.5, 10.8)),
    mats.tradRoofTile
  );
  restRoof.position.y = 4.65;
  restRoof.castShadow = true;

  restaurant.add(restBody, restRoof);
  addEntranceDoorway(restaurant, ctx, mats, 0, -5.0, 2.8, 2.3, -1, mats.wood);
  addWindowGrid(restaurant, ctx, mats, 2, 1, 7.2, 1.7, 2.0, -5.02, 2.0, 1.4);
  ctx.group.add(restaurant);

  ctx.colliders.push({
    id: 'ent-restaurant',
    minX: -0.1,
    maxX: 11.1,
    minY: 0,
    maxY: 5.0,
    minZ: 4.9,
    maxZ: 15.1,
    blocksCamera: true,
  });

  // Cine Hanamori (2 pisos, 16 × 12 m en X: -1.5, Z: +25)
  const cinema = new THREE.Group();
  cinema.position.set(-1.5, 0, 25);

  const cinemaBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(16, 7.8, 12)),
    mats.cinemaWall
  );
  cinemaBody.position.y = 3.9;
  cinemaBody.castShadow = true;
  cinemaBody.receiveShadow = true;

  const cinemaTrim = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(16.4, 0.45, 12.4)),
    mats.cinemaMarquee
  );
  cinemaTrim.position.y = 7.95;

  const marqueeBoard = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(7.2, 1.2, 0.4)),
    mats.cinemaMarquee
  );
  marqueeBoard.position.set(0, 4.4, -6.1);

  cinema.add(cinemaBody, cinemaTrim, marqueeBoard);
  addEntranceDoorway(cinema, ctx, mats, 0, -6.0, 4.4, 2.7, -1, mats.cinemaMarquee);
  ctx.group.add(cinema);

  ctx.colliders.push({
    id: 'ent-cinema',
    minX: -9.6,
    maxX: 6.6,
    minY: 0,
    maxY: 8.2,
    minZ: 18.9,
    maxZ: 31.1,
    blocksCamera: true,
  });

  addBench(ctx, mats, 'ent-bench-1', -13.5, 22.5, Math.PI / 2);
  addBench(ctx, mats, 'ent-bench-2', 10.5, 22.5, -Math.PI / 2);
  addStreetLamp(ctx, mats, 'ent-lamp-1', -2.0, 16.5);
  addTree(ctx, mats, 'ent-tree-1', 10.5, 29.0, true, 0.95);

  // =========================================================================
  // 2. DISTRITO RESIDENCIAL (38 × 32 m = 1,216 m², X: +14.5..+52.5, Z: +2..+34)
  // =========================================================================
  addGroundPlane(ctx, 33.5, 18, 38, 32, 0.008, mats.grass);
  // Calle residencial Norte-Sur (X: 33.5) y ramales Este-Oeste sin solapamiento Z-fighting en el cruce
  addGroundPlane(ctx, 33.5, 18, 5.2, 32, 0.016, mats.asphaltRoad);
  addGroundPlane(ctx, 22.7, 18, 16.4, 4.2, 0.016, mats.asphaltRoad);
  addGroundPlane(ctx, 44.3, 18, 16.4, 4.2, 0.016, mats.asphaltRoad);
  addGroundPlane(ctx, 33.5, 18, 7.2, 32, 0.014, mats.sidewalk);

  // Edificio de Departamentos (3 pisos, 12 × 10 m en X: +23, Z: +10)
  const apt = new THREE.Group();
  apt.position.set(23, 0, 10);

  const aptBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(12, 9.6, 10)),
    mats.apartmentWall
  );
  aptBody.position.y = 4.8;
  aptBody.castShadow = true;
  aptBody.receiveShadow = true;

  const aptRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(12.4, 0.4, 10.4)),
    mats.stationRoof
  );
  aptRoof.position.y = 9.8;
  aptRoof.castShadow = true;

  // Balcones en pisos 2 y 3 mirando hacia la calle (+X)
  [3.6, 6.8].forEach((by) => {
    const balcony = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.95, 0.85, 7.4)),
      mats.schoolTrimWhite
    );
    balcony.position.set(6.4, by, 0);
    balcony.castShadow = true;
    apt.add(balcony);
  });

  apt.add(aptBody, aptRoof);
  addEntranceDoorway(apt, ctx, mats, 0, 5.0, 2.6, 2.3, 1, mats.stationRoof);
  addWindowGrid(apt, ctx, mats, 2, 1, 7.6, 1.8, 3.1, 5.02, 1.6, 1.3);
  addWindowGrid(apt, ctx, mats, 3, 2, 7.6, 4.9, 3.1, 5.02, 1.6, 1.3);
  addWindowGrid(apt, ctx, mats, 3, 3, 7.2, 1.8, 3.1, 6.02, 1.5, 1.3, Math.PI / 2);
  ctx.group.add(apt);

  ctx.colliders.push({
    id: 'res-apartments',
    minX: 16.9,
    maxX: 29.8,
    minY: 0,
    maxY: 10.0,
    minZ: 4.9,
    maxZ: 15.1,
    blocksCamera: true,
  });

  // Casa japonesa moderna (2 pisos, 11 × 9 m en X: +44, Z: +9.5)
  const modHouse = new THREE.Group();
  modHouse.position.set(44, 0, 9.5);

  const modLower = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(11, 3.4, 9)),
    mats.modernWall
  );
  modLower.position.y = 1.7;
  modLower.castShadow = true;
  modLower.receiveShadow = true;

  const modUpper = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(9.6, 3.2, 8.2)),
    mats.wood
  );
  modUpper.position.set(0.4, 5.0, 0);
  modUpper.castShadow = true;

  const modRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(10.2, 0.3, 8.8)),
    mats.darkMetal
  );
  modRoof.position.set(0.4, 6.75, 0);

  modHouse.add(modLower, modUpper, modRoof);
  addEntranceDoorway(modHouse, ctx, mats, 0, 4.5, 2.0, 2.2, 1, mats.darkMetal);
  addWindowGrid(modHouse, ctx, mats, 2, 1, 5.8, 4.9, 2.4, 4.12, 1.8, 1.3);
  ctx.group.add(modHouse);

  ctx.colliders.push({
    id: 'res-modern-house',
    minX: 38.4,
    maxX: 49.6,
    minY: 0,
    maxY: 6.9,
    minZ: 4.9,
    maxZ: 14.1,
    blocksCamera: true,
  });

  // Casa japonesa tradicional (12 × 10 m en X: +23.5, Z: +26)
  const tradHouse = new THREE.Group();
  tradHouse.position.set(23.5, 0, 26);

  const tradBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(12, 3.6, 10)),
    mats.tradPlaster
  );
  tradBody.position.y = 1.8;
  tradBody.castShadow = true;
  tradBody.receiveShadow = true;

  const tradRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.ConeGeometry(8.8, 2.6, 4)),
    mats.tradRoofTile
  );
  tradRoof.position.y = 4.9;
  tradRoof.rotation.y = Math.PI / 4;
  tradRoof.scale.set(1.08, 1, 0.92);
  tradRoof.castShadow = true;

  const engawa = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(8.2, 0.28, 1.4)),
    mats.wood
  );
  engawa.position.set(0, 0.14, -5.5);

  tradHouse.add(tradBody, tradRoof, engawa);
  addEntranceDoorway(tradHouse, ctx, mats, 0, -5.0, 2.2, 2.2, -1, mats.tradRoofTile);
  addWindowGrid(tradHouse, ctx, mats, 2, 1, 6.8, 1.8, 2.0, -5.02, 1.9, 1.3);
  ctx.group.add(tradHouse);

  ctx.colliders.push({
    id: 'res-trad-house',
    minX: 17.4,
    maxX: 29.6,
    minY: 0,
    maxY: 6.2,
    minZ: 20.9,
    maxZ: 31.1,
    blocksCamera: true,
  });

  // Casa familiar (2 pisos, 11 × 10 m en X: +44, Z: +26)
  const famHouse = new THREE.Group();
  famHouse.position.set(44, 0, 26);

  const famBody = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(11, 5.8, 10)),
    mats.familyHouseWall
  );
  famBody.position.y = 2.9;
  famBody.castShadow = true;
  famBody.receiveShadow = true;

  const famRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.ConeGeometry(8.2, 2.4, 4)),
    mats.familyRoof
  );
  famRoof.position.y = 7.0;
  famRoof.rotation.y = Math.PI / 4;
  famRoof.castShadow = true;

  famHouse.add(famBody, famRoof);
  addEntranceDoorway(famHouse, ctx, mats, 0, -5.0, 2.0, 2.2, -1, mats.familyRoof);
  addWindowGrid(famHouse, ctx, mats, 2, 2, 6.4, 1.7, 2.6, -5.02, 1.6, 1.3);
  ctx.group.add(famHouse);

  ctx.colliders.push({
    id: 'res-family-house',
    minX: 38.4,
    maxX: 49.6,
    minY: 0,
    maxY: 8.2,
    minZ: 20.9,
    maxZ: 31.1,
    blocksCamera: true,
  });

  // Árboles y farolas residenciales
  addTree(ctx, mats, 'res-tree-1', 16.5, 13.5, true, 0.9);
  addTree(ctx, mats, 'res-tree-2', 37.5, 29.5, false, 0.95);
  addStreetLamp(ctx, mats, 'res-lamp-1', 30.6, 7.5);
  addStreetLamp(ctx, mats, 'res-lamp-2', 36.4, 22.5);
  addBench(ctx, mats, 'res-bench-1', 37.2, 14.8, 0);
}
