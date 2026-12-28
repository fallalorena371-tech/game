import * as THREE from 'three';

export interface HanamoriMaterialSet {
  promenadeTile: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  asphaltRoad: THREE.MeshStandardMaterial;
  crosswalk: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  schoolCourtyard: THREE.MeshStandardMaterial;
  schoolWallPink: THREE.MeshStandardMaterial;
  schoolTrimWhite: THREE.MeshStandardMaterial;
  schoolFloorYellow: THREE.MeshStandardMaterial;
  schoolWood: THREE.MeshStandardMaterial;
  glassWindow: THREE.MeshStandardMaterial;
  doorFrame: THREE.MeshStandardMaterial;
  stationWall: THREE.MeshStandardMaterial;
  stationRoof: THREE.MeshStandardMaterial;
  platformConcrete: THREE.MeshStandardMaterial;
  platformSafetyLine: THREE.MeshStandardMaterial;
  railBallast: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  commercialCream: THREE.MeshStandardMaterial;
  commercialAccent: THREE.MeshStandardMaterial;
  konbiniTeal: THREE.MeshStandardMaterial;
  cafeAwning: THREE.MeshStandardMaterial;
  cinemaWall: THREE.MeshStandardMaterial;
  cinemaMarquee: THREE.MeshStandardMaterial;
  apartmentWall: THREE.MeshStandardMaterial;
  tradPlaster: THREE.MeshStandardMaterial;
  tradRoofTile: THREE.MeshStandardMaterial;
  modernWall: THREE.MeshStandardMaterial;
  familyHouseWall: THREE.MeshStandardMaterial;
  familyRoof: THREE.MeshStandardMaterial;
  sakuraBlossom: THREE.MeshStandardMaterial;
  greenFoliage: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createTiledPavingTexture(
  baseA: string,
  baseB: string,
  grout: string,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, size, size);

  const cells = 4;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? baseA : baseB;
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
    }
  }

  for (let i = 0; i < 650; i++) {
    const x = (i * 59) % size;
    const y = (i * 107) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(90,75,70,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createGrassTexture(repeatX: number, repeatY: number, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#92bf82';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 800; i++) {
    const x = (i * 47) % size;
    const y = (i * 89) % size;
    ctx.fillStyle = i % 3 === 0 ? '#84b175' : '#a1cc91';
    ctx.fillRect(x, y, 3, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createCrosswalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6c727a';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#f8f8f6';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(i * 32 + 6, 12, 18, h - 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createWindowGlassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#c0e2f5');
  grad.addColorStop(0.55, '#9ac9e5');
  grad.addColorStop(1, '#7fb2d3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Reflejo diurno suave pintado en textura para evitar destellos dinámicos
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(44, 0);
  ctx.lineTo(14, 72);
  ctx.lineTo(0, 72);
  ctx.lineTo(0, 32);
  ctx.closePath();
  ctx.fill();

  // Sutil división de hoja interior
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

export function createHanamoriMaterials(maxAnisotropy: number): HanamoriMaterialSet {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const promenadeTex = trackTex(
    createTiledPavingTexture('#eee3da', '#e5d8ce', '#cbbdb2', 36, 2, maxAnisotropy)
  );
  const courtyardTex = trackTex(
    createTiledPavingTexture('#f3ebea', '#eae0df', '#d1c2c3', 12, 10, maxAnisotropy)
  );
  const sidewalkTex = trackTex(
    createTiledPavingTexture('#e5e0dc', '#dcd6d1', '#beb7b1', 8, 8, maxAnisotropy)
  );
  const grassTex = trackTex(createGrassTexture(22, 16, maxAnisotropy));
  const crosswalkTex = trackTex(createCrosswalkTexture(maxAnisotropy));
  const windowGlassTex = trackTex(createWindowGlassTexture(maxAnisotropy));

  return {
    promenadeTile: trackMat(
      new THREE.MeshStandardMaterial({ map: promenadeTex, roughness: 0.8, metalness: 0.03 })
    ),
    sidewalk: trackMat(
      new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.84, metalness: 0.02 })
    ),
    asphaltRoad: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x676d75, roughness: 0.9, metalness: 0.02 })
    ),
    crosswalk: trackMat(
      new THREE.MeshStandardMaterial({ map: crosswalkTex, roughness: 0.85, metalness: 0.02 })
    ),
    grass: trackMat(
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.0 })
    ),
    schoolCourtyard: trackMat(
      new THREE.MeshStandardMaterial({ map: courtyardTex, roughness: 0.78, metalness: 0.03 })
    ),
    // Paleta oficial escolar confirmada
    schoolWallPink: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfbe3ec, roughness: 0.76, metalness: 0.02 })
    ),
    schoolTrimWhite: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.02,
        envMapIntensity: 0.35,
      })
    ),
    schoolFloorYellow: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf5e8a6, roughness: 0.74, metalness: 0.02 })
    ),
    schoolWood: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb68a62, roughness: 0.68, metalness: 0.04 })
    ),
    glassWindow: trackMat(
      new THREE.MeshStandardMaterial({
        map: windowGlassTex,
        color: 0xffffff,
        roughness: 0.52,
        metalness: 0.04,
        envMapIntensity: 0.16,
      })
    ),
    doorFrame: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x52484d, roughness: 0.42, metalness: 0.45 })
    ),
    stationWall: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeaf0f6, roughness: 0.72, metalness: 0.05 })
    ),
    stationRoof: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4d688a, roughness: 0.48, metalness: 0.25 })
    ),
    platformConcrete: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.84, metalness: 0.03 })
    ),
    platformSafetyLine: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf0c94c, roughness: 0.65, metalness: 0.05 })
    ),
    railBallast: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c7672, roughness: 0.96, metalness: 0.0 })
    ),
    railSteel: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.3, metalness: 0.85 })
    ),
    wood: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xae815a, roughness: 0.74, metalness: 0.04 })
    ),
    darkMetal: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x424752, roughness: 0.36, metalness: 0.74 })
    ),
    commercialCream: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfaf2e8, roughness: 0.7, metalness: 0.04 })
    ),
    commercialAccent: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe3a876, roughness: 0.6, metalness: 0.08 })
    ),
    konbiniTeal: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x67b3a9, roughness: 0.55, metalness: 0.1 })
    ),
    cafeAwning: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe98aa6, roughness: 0.68, metalness: 0.04 })
    ),
    cinemaWall: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c4b75, roughness: 0.68, metalness: 0.1 })
    ),
    cinemaMarquee: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf9d88c,
        emissive: 0xf3ba4f,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      })
    ),
    apartmentWall: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf2e8e2, roughness: 0.76, metalness: 0.02 })
    ),
    tradPlaster: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.84, metalness: 0.0 })
    ),
    tradRoofTile: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x454a54, roughness: 0.56, metalness: 0.18 })
    ),
    modernWall: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.68, metalness: 0.05 })
    ),
    familyHouseWall: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf7e6d9, roughness: 0.78, metalness: 0.02 })
    ),
    familyRoof: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb86f5c, roughness: 0.65, metalness: 0.06 })
    ),
    sakuraBlossom: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf7b9cf, roughness: 0.76, metalness: 0.02 })
    ),
    greenFoliage: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6ea268, roughness: 0.86, metalness: 0.0 })
    ),
    trunk: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6e5144, roughness: 0.9, metalness: 0.0 })
    ),
    water: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x82cbe2,
        roughness: 0.12,
        metalness: 0.2,
        transparent: true,
        opacity: 0.86,
      })
    ),
    stone: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd5ccc7, roughness: 0.84, metalness: 0.04 })
    ),
    lampGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d4,
        emissive: 0xffdf99,
        emissiveIntensity: 0.55,
        roughness: 0.3,
      })
    ),
    dispose: () => {
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
