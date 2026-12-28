import * as THREE from 'three';
import { BoxCollider } from '../WorldConfig';
import { HanamoriMaterialSet } from '../HanamoriMaterials';

export interface ZoneBuilderContext {
  group: THREE.Group;
  colliders: BoxCollider[];
  trackGeo: <T extends THREE.BufferGeometry>(geo: T) => T;
}

export function addGroundPlane(
  ctx: ZoneBuilderContext,
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  material: THREE.Material
): void {
  const mesh = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(w, d)), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  ctx.group.add(mesh);
}

export function addBench(
  ctx: ZoneBuilderContext,
  mats: HanamoriMaterialSet,
  id: string,
  x: number,
  z: number,
  rotY: number
): void {
  const bench = new THREE.Group();
  const seat = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.7, 0.08, 0.5)), mats.wood);
  seat.position.y = 0.44;
  seat.castShadow = true;
  seat.receiveShadow = true;

  const back = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.7, 0.38, 0.07)), mats.wood);
  back.position.set(0, 0.7, -0.22);
  back.rotation.x = -0.12;
  back.castShadow = true;

  const legGeo = ctx.trackGeo(new THREE.BoxGeometry(0.07, 0.42, 0.46));
  const legL = new THREE.Mesh(legGeo, mats.darkMetal);
  legL.position.set(-0.68, 0.21, 0);
  const legR = new THREE.Mesh(legGeo, mats.darkMetal);
  legR.position.set(0.68, 0.21, 0);

  bench.add(seat, back, legL, legR);
  bench.position.set(x, 0, z);
  bench.rotation.y = rotY;
  ctx.group.add(bench);

  const rotated = Math.abs(Math.sin(rotY)) > 0.7;
  const hw = rotated ? 0.3 : 0.88;
  const hd = rotated ? 0.88 : 0.3;
  ctx.colliders.push({
    id,
    minX: x - hw,
    maxX: x + hw,
    minY: 0,
    maxY: 0.9,
    minZ: z - hd,
    maxZ: z + hd,
    blocksCamera: false,
  });
}

export function addStreetLamp(
  ctx: ZoneBuilderContext,
  mats: HanamoriMaterialSet,
  id: string,
  x: number,
  z: number
): void {
  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.05, 0.075, 2.8, 8)),
    mats.darkMetal
  );
  pole.position.y = 1.4;
  pole.castShadow = true;

  const head = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.2, 0.14, 0.32, 8)),
    mats.lampGlow
  );
  head.position.y = 2.92;

  const cap = new THREE.Mesh(
    ctx.trackGeo(new THREE.ConeGeometry(0.26, 0.14, 8)),
    mats.darkMetal
  );
  cap.position.y = 3.14;

  lamp.add(pole, head, cap);
  lamp.position.set(x, 0, z);
  ctx.group.add(lamp);

  ctx.colliders.push({
    id,
    minX: x - 0.15,
    maxX: x + 0.15,
    minY: 0,
    maxY: 3.2,
    minZ: z - 0.15,
    maxZ: z + 0.15,
    blocksCamera: false,
  });
}

export function addTree(
  ctx: ZoneBuilderContext,
  mats: HanamoriMaterialSet,
  id: string,
  x: number,
  z: number,
  isSakura: boolean,
  scale = 1
): void {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.16 * scale, 0.25 * scale, 2.1 * scale, 8)),
    mats.trunk
  );
  trunk.position.y = 1.05 * scale;
  trunk.castShadow = true;

  const foliageMat = isSakura ? mats.sakuraBlossom : mats.greenFoliage;
  const crownGeo = ctx.trackGeo(new THREE.IcosahedronGeometry(1.25 * scale, 1));

  const c1 = new THREE.Mesh(crownGeo, foliageMat);
  c1.position.set(0, 2.75 * scale, 0);
  c1.scale.set(1.12, 0.85, 1.12);
  c1.castShadow = true;

  const c2 = new THREE.Mesh(crownGeo, foliageMat);
  c2.position.set(0.55 * scale, 2.45 * scale, 0.35 * scale);
  c2.scale.set(0.7, 0.62, 0.7);
  c2.castShadow = true;

  const c3 = new THREE.Mesh(crownGeo, foliageMat);
  c3.position.set(-0.5 * scale, 2.5 * scale, -0.3 * scale);
  c3.scale.set(0.66, 0.6, 0.66);
  c3.castShadow = true;

  tree.add(trunk, c1, c2, c3);
  tree.position.set(x, 0, z);
  ctx.group.add(tree);

  ctx.colliders.push({
    id,
    minX: x - 0.32 * scale,
    maxX: x + 0.32 * scale,
    minY: 0,
    maxY: 2.5,
    minZ: z - 0.32 * scale,
    maxZ: z + 0.32 * scale,
    blocksCamera: true,
  });
}

export function addPlanter(
  ctx: ZoneBuilderContext,
  mats: HanamoriMaterialSet,
  id: string,
  x: number,
  z: number,
  w = 1.4,
  d = 1.4
): void {
  const planter = new THREE.Group();
  const box = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, 0.44, d)), mats.stone);
  box.position.y = 0.22;
  box.castShadow = true;
  box.receiveShadow = true;

  const bush = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(w - 0.22, 0.34, d - 0.22)),
    mats.greenFoliage
  );
  bush.position.y = 0.56;
  bush.castShadow = true;

  const flower = new THREE.Mesh(
    ctx.trackGeo(new THREE.DodecahedronGeometry(0.24, 0)),
    mats.sakuraBlossom
  );
  flower.position.set(0.18, 0.78, 0);

  planter.add(box, bush, flower);
  planter.position.set(x, 0, z);
  ctx.group.add(planter);

  ctx.colliders.push({
    id,
    minX: x - w / 2,
    maxX: x + w / 2,
    minY: 0,
    maxY: 0.9,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    blocksCamera: false,
  });
}

/**
 * Crea hileras de ventanas enmarcadas sobre la fachada de un edificio para evitar cajas vacías.
 */
export function addWindowGrid(
  parent: THREE.Group,
  ctx: ZoneBuilderContext,
  mats: HanamoriMaterialSet,
  cols: number,
  floors: number,
  spanWidth: number,
  startY: number,
  floorHeight: number,
  zOffset: number,
  winW = 1.45,
  winH = 1.35,
  rotateY = 0
): void {
  const frameGeo = ctx.trackGeo(new THREE.BoxGeometry(winW + 0.18, winH + 0.18, 0.08));
  const glassGeo = ctx.trackGeo(new THREE.BoxGeometry(winW, winH, 0.05));
  const outwardSign = zOffset >= 0 ? 1 : -1;

  for (let f = 0; f < floors; f++) {
    const wy = startY + f * floorHeight;
    for (let c = 0; c < cols; c++) {
      const t = cols === 1 ? 0 : c / (cols - 1) - 0.5;
      const wx = t * spanWidth;

      const winGroup = new THREE.Group();
      const frame = new THREE.Mesh(frameGeo, mats.schoolTrimWhite);
      frame.position.z = outwardSign * 0.015;

      const glass = new THREE.Mesh(glassGeo, mats.glassWindow);
      glass.position.z = outwardSign * 0.065;

      winGroup.add(frame, glass);

      if (rotateY === 0) {
        winGroup.position.set(wx, wy, zOffset);
      } else {
        winGroup.position.set(zOffset, wy, wx);
        winGroup.rotation.y = rotateY;
      }
      parent.add(winGroup);
    }
  }
}

/**
 * Puerta visible con marco y marquesina sobre fachada frontal (+Z o -Z).
 */
export function addEntranceDoorway(
  parent: THREE.Group,
  ctx: ZoneBuilderContext,
  mats: HanamoriMaterialSet,
  x: number,
  z: number,
  doorW: number,
  doorH: number,
  facingSign: 1 | -1,
  canopyMat: THREE.Material
): void {
  const doorway = new THREE.Group();
  doorway.position.set(x, 0, z);

  const frame = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(doorW + 0.36, doorH + 0.24, 0.14)),
    mats.doorFrame
  );
  frame.position.set(0, (doorH + 0.24) / 2, facingSign * 0.05);

  const glass = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(doorW, doorH, 0.08)),
    mats.glassWindow
  );
  glass.position.set(0, doorH / 2, facingSign * 0.11);

  const step = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(doorW + 0.8, 0.12, 0.78)),
    mats.stone
  );
  step.position.set(0, 0.06, facingSign * 0.56);
  step.receiveShadow = true;

  const canopy = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(doorW + 1.1, 0.18, 1.35)),
    canopyMat
  );
  canopy.position.set(0, doorH + 0.28, facingSign * 0.72);
  canopy.castShadow = true;

  doorway.add(frame, glass, step, canopy);
  parent.add(doorway);
}
