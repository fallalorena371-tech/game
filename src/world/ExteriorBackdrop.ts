import * as THREE from 'three';
import { HANAMORI_BOUNDS } from './WorldConfig';
import { HanamoriMaterialSet } from './HanamoriMaterials';

export interface BackdropResult {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Construye el paisaje exterior decorativo fuera del área jugable (105 × 68 m):
 * - Terreno natural extendido
 * - Colinas lejanas
 * - Árboles exteriores (InstancedMesh para rendimiento óptimo en Android)
 * - Vías ferroviarias que continúan hacia el horizonte
 * - Transición natural con borde perimetral bajo
 */
export function buildExteriorBackdrop(mats: HanamoriMaterialSet): BackdropResult {
  const group = new THREE.Group();
  group.name = 'HanamoriExteriorBackdrop';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Terreno natural extendido alrededor de Hanamori (no jugable)
  const outerGroundMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x99c28b, roughness: 0.94, metalness: 0.0 })
  );
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(340, 300)),
    outerGroundMat
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // 2. Borde perimetral sutil que delimita visualmente el terreno jugable de 105 × 68 m
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcfc4be, roughness: 0.85 })
  );
  const northCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(106, 0.35, 0.5)), curbMat);
  northCurb.position.set(0, 0.175, HANAMORI_BOUNDS.minZ - 0.3);
  const southCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(106, 0.35, 0.5)), curbMat);
  southCurb.position.set(0, 0.175, HANAMORI_BOUNDS.maxZ + 0.3);
  const westCurbN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.35, 1.0)), curbMat);
  westCurbN.position.set(HANAMORI_BOUNDS.minX - 0.3, 0.175, -34.0);
  const westCurbS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.35, 62.9)), curbMat);
  westCurbS.position.set(HANAMORI_BOUNDS.minX - 0.3, 0.175, 3.05);
  const eastCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.35, 69)), curbMat);
  eastCurb.position.set(HANAMORI_BOUNDS.maxX + 0.3, 0.175, 0);
  group.add(northCurb, southCurb, westCurbN, westCurbS, eastCurb);

  // 3. Vías del tren continuando visualmente al horizonte oeste y borde norte
  const extBallast = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(110, 0.04, 6.2)),
    mats.railBallast
  );
  extBallast.position.set(-107.5, -0.01, -31.5);
  group.add(extBallast);

  const extRailGeo = trackGeo(new THREE.BoxGeometry(110, 0.12, 0.12));
  const extRailN = new THREE.Mesh(extRailGeo, mats.railSteel);
  extRailN.position.set(-107.5, 0.09, -32.2);
  const extRailS = new THREE.Mesh(extRailGeo, mats.railSteel);
  extRailS.position.set(-107.5, 0.09, -30.8);
  group.add(extRailN, extRailS);

  // 4. Colinas lejanas alrededor del horizonte
  const hillMatNear = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8cb884, roughness: 0.95 })
  );
  const hillMatFar = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9ec0a4, roughness: 0.96 })
  );

  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const hillSpecs: Array<[number, number, number, number, number, boolean]> = [
    [-70, -76, 46, 18, 28, true],
    [-10, -86, 56, 24, 32, false],
    [56, -78, 48, 20, 30, true],
    [92, -30, 36, 16, 44, false],
    [94, 34, 42, 18, 40, true],
    [48, 84, 52, 17, 28, false],
    [-25, 88, 58, 19, 32, true],
    [-95, 42, 42, 16, 46, false],
    [-98, -12, 38, 14, 34, true],
  ];

  hillSpecs.forEach(([hx, hz, sx, sy, sz, near]) => {
    const hill = new THREE.Mesh(hillGeo, near ? hillMatNear : hillMatFar);
    hill.position.set(hx, -0.5, hz);
    hill.scale.set(sx, sy, sz);
    group.add(hill);
  });

  // 5. Arboleda exterior usando InstancedMesh (muy ligero para Android)
  const treeCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2;
    const radiusX = 62 + ((i * 17) % 34);
    const radiusZ = 42 + ((i * 23) % 28);
    const tx = Math.cos(angle) * radiusX;
    const tz = Math.sin(angle) * radiusZ;
    // Evitar invadir las vías férreas exteriores
    if (tx < -48 && Math.abs(tz + 31.5) < 6) continue;
    const scale = 0.85 + ((i * 13) % 10) * 0.04;
    treeCoords.push([tx, tz, scale]);
  }

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 2.4, 7));
  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.65, 1));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.trunk, treeCoords.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, mats.greenFoliage, treeCoords.length);

  const dummy = new THREE.Object3D();
  treeCoords.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 1.2 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 3.3 * sc, tz);
    dummy.scale.set(sc * 1.15, sc * 0.92, sc * 1.15);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  group.add(trunkInst, crownInst);

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
