import * as THREE from 'three';
import suzuNeutralUrl from '../assets/images/suzu_neutral_tpose_1796683083116.jpg';
import suzuSideUrl from '../assets/images/suzu_side_2d_1796684356701.jpg';
import suzuBackUrl from '../assets/images/suzu_back_2d_1796684357548.jpg';
import { createContactShadowTexture } from './SuzuTextures';

export type SuzuAnimClipName = 'Idle' | 'Walk' | 'Run' | 'Wave';
export type Suzu2DRenderStyle = 'auto' | 'layers9';

const _worldPos = new THREE.Vector3();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

interface CleanSpriteCanvas {
  canvas: HTMLCanvasElement;
  topY: number;
  bottomY: number;
  centerX: number;
}

interface DeformableLayer {
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  depthMaterial: THREE.MeshDepthMaterial;
  geometry: THREE.PlaneGeometry;
  basePos: Float32Array;
  basePosX: number;
  basePosY: number;
  baseRotZ: number;
  widthMeters: number;
  heightMeters: number;
  partX0: number;
  partY0: number;
  partW: number;
  partH: number;
}

/**
 * Elimina el fondo blanco exterior mediante inundación BFS desde los bordes,
 * suaviza los contornos exteriores y preserva todas las prendas blancas internas.
 */
function createCleanAlphaCanvas(img: HTMLImageElement): CleanSpriteCanvas {
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  const isBgCandidate = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    return lum >= 235 && chroma <= 18;
  };

  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (idx: number) => {
    if (isBg[idx] === 0 && isBgCandidate(idx)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    tryEnqueue(x);
    tryEnqueue((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    tryEnqueue(y * w);
    tryEnqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) tryEnqueue(idx - 1);
    if (x < w - 1) tryEnqueue(idx + 1);
    if (y > 0) tryEnqueue(idx - w);
    if (y < h - 1) tryEnqueue(idx + w);
  }

  let topY = h;
  let bottomY = 0;

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (isBg[i] === 1) {
      data[p + 3] = 0;
      continue;
    }

    const x = i % w;
    const y = (i - x) / w;
    const touchesBg =
      (x > 0 && isBg[i - 1] === 1) ||
      (x < w - 1 && isBg[i + 1] === 1) ||
      (y > 0 && isBg[i - w] === 1) ||
      (y < h - 1 && isBg[i + w] === 1);

    if (touchesBg) {
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum >= 216 && chroma <= 24) {
        const alphaNorm = THREE.MathUtils.clamp((244 - lum) / 30, 0.2, 1);
        data[p + 3] = Math.round(alphaNorm * 255);
        data[p] = Math.round(r * 0.9);
        data[p + 1] = Math.round(g * 0.88);
        data[p + 2] = Math.round(b * 0.9);
      }
    }

    if (data[p + 3] > 32) {
      if (y < topY) topY = y;
      if (y > bottomY) bottomY = y;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (bottomY <= topY) {
    topY = 0;
    bottomY = h - 1;
  }

  return {
    canvas,
    topY,
    bottomY,
    centerX: w * 0.5,
  };
}

function extractMaskedTexture(
  srcCanvas: HTMLCanvasElement,
  x0: number,
  y0: number,
  cw: number,
  ch: number,
  maxAnisotropy: number,
  mutator?: (gx: number, gy: number, data: Uint8ClampedArray, offset: number) => void
): {
  texture: THREE.CanvasTexture;
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  cw: number;
  ch: number;
} {
  const partCanvas = document.createElement('canvas');
  partCanvas.width = cw;
  partCanvas.height = ch;
  const ctx = partCanvas.getContext('2d')!;
  ctx.drawImage(srcCanvas, x0, y0, cw, ch, 0, 0, cw, ch);

  if (mutator) {
    const imgData = ctx.getImageData(0, 0, cw, ch);
    const data = imgData.data;
    for (let ly = 0; ly < ch; ly++) {
      const gy = y0 + ly;
      for (let lx = 0; lx < cw; lx++) {
        const gx = x0 + lx;
        const offset = (ly * cw + lx) * 4;
        mutator(gx, gy, data, offset);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const texture = new THREE.CanvasTexture(partCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  return {
    texture,
    x0,
    y0,
    cx: x0 + cw * 0.5,
    cy: y0 + ch * 0.5,
    cw,
    ch,
  };
}

/**
 * Modelo 2D oficial de Suzu estilo Live2D con deformadores suaves por malla
 * y capas articuladas en las tres direcciones 360° (frente 9 capas, perfil y espalda),
 * conservando íntegramente su diseño original sin cortes ni saltos bruscos.
 */
export class SuzuLive2DModel {
  public readonly root = new THREE.Group();
  public readonly radius = 0.32;
  public readonly height = 1.57;

  private readonly billboardPivot = new THREE.Group();
  private readonly animPivot = new THREE.Group();
  private readonly frontRoot = new THREE.Group();
  private readonly sideRoot = new THREE.Group();
  private readonly backRoot = new THREE.Group();
  private readonly contactShadow: THREE.Mesh;

  // Rig frontal Live2D (9 capas separadas + deformación orgánica de codos, rodillas, falda y cabello)
  private frontLayers: DeformableLayer[] = [];
  private backHairLayer: DeformableLayer | null = null;
  private leftArmLayer: DeformableLayer | null = null;
  private rightArmLayer: DeformableLayer | null = null;
  private leftLegLayer: DeformableLayer | null = null;
  private rightLegLayer: DeformableLayer | null = null;
  private leftFootLayer: DeformableLayer | null = null;
  private rightFootLayer: DeformableLayer | null = null;
  private torsoLayer: DeformableLayer | null = null;
  private skirtLayer: DeformableLayer | null = null;
  private headLayer: DeformableLayer | null = null;
  private frontHairLayer: DeformableLayer | null = null;
  private blinkOverlayMesh: THREE.Mesh | null = null;
  private blinkMat: THREE.MeshBasicMaterial | null = null;

  // Rig de perfil 2D articulado (piernas, brazo, cabello y falda en movimiento real)
  private sideLayers: DeformableLayer[] = [];
  private sideBackLeg: DeformableLayer | null = null;
  private sideFrontLeg: DeformableLayer | null = null;
  private sideUpper: DeformableLayer | null = null;
  private sideSy = 1;
  private sideSx = 1;

  // Rig de espalda 2D articulado (piernas, brazos, cabello y falda en movimiento real)
  private backLayers: DeformableLayer[] = [];
  private backLeftLeg: DeformableLayer | null = null;
  private backRightLeg: DeformableLayer | null = null;
  private backUpper: DeformableLayer | null = null;
  private backSx = 1;
  private backSy = 1;

  private walkPhase = 0;
  private animBlend = 0;
  private waveBlend = 0;
  private manualClipMode: SuzuAnimClipName | 'auto' = 'auto';
  private renderStyle: Suzu2DRenderStyle = 'auto';
  private relTurnYaw = 0;
  private nextBlinkAt = 2.4;
  private blinkEndAt = 0;
  private disposed = false;

  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(maxAnisotropy: number) {
    this.root.name = 'SuzuLive2D';

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.CircleGeometry(0.34, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    this.disposables.push(shadowTex, shadowGeo, shadowMat);

    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.012;
    this.root.add(this.contactShadow);

    this.root.add(this.billboardPivot);
    this.billboardPivot.add(this.animPivot);
    this.animPivot.add(this.frontRoot);
    this.animPivot.add(this.sideRoot);
    this.animPivot.add(this.backRoot);

    this.loadImage(suzuNeutralUrl, (img) => this.buildFrontNineLayerRig(img, maxAnisotropy));
    this.loadImage(suzuSideUrl, (img) => this.buildSideArticulatedRig(img, maxAnisotropy));
    this.loadImage(suzuBackUrl, (img) => this.buildBackArticulatedRig(img, maxAnisotropy));
  }

  private loadImage(url: string, onLoad: (img: HTMLImageElement) => void): void {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (!this.disposed) onLoad(img);
    };
    img.src = url;
  }

  private create2DMaterial(texture: THREE.CanvasTexture): {
    material: THREE.MeshStandardMaterial;
    depthMaterial: THREE.MeshDepthMaterial;
  } {
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.36,
      transparent: true,
      alphaTest: 0.24,
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    const depthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: texture,
      alphaTest: 0.32,
    });

    this.disposables.push(texture, material, depthMaterial);
    return { material, depthMaterial };
  }

  private createLayer(
    parent: THREE.Object3D,
    part: ReturnType<typeof extractMaskedTexture>,
    pivotX: number,
    pivotY: number,
    zOrder: number,
    segsX: number,
    segsY: number,
    mpp: number,
    centerX: number,
    bottomY: number,
    restRotZ = 0,
    relativeToPivotY?: number,
    renderOrder = 1
  ): DeformableLayer {
    const pivot = new THREE.Group();
    const basePosX = (pivotX - centerX) * mpp;
    const basePosY =
      relativeToPivotY !== undefined ? relativeToPivotY : (bottomY - pivotY) * mpp;
    pivot.position.set(basePosX, basePosY, zOrder);
    pivot.rotation.z = restRotZ;

    const widthMeters = part.cw * mpp;
    const heightMeters = part.ch * mpp;
    const geo = new THREE.PlaneGeometry(widthMeters, heightMeters, segsX, segsY);
    const basePos = new Float32Array(geo.attributes.position.array);
    this.disposables.push(geo);

    const { material, depthMaterial } = this.create2DMaterial(part.texture);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set((part.cx - pivotX) * mpp, (pivotY - part.cy) * mpp, 0);
    mesh.castShadow = true;
    mesh.customDepthMaterial = depthMaterial;
    mesh.renderOrder = renderOrder;
    pivot.add(mesh);
    parent.add(pivot);

    return {
      pivot,
      mesh,
      material,
      depthMaterial,
      geometry: geo,
      basePos,
      basePosX,
      basePosY,
      baseRotZ: restRotZ,
      widthMeters,
      heightMeters,
      partX0: part.x0,
      partY0: part.y0,
      partW: part.cw,
      partH: part.ch,
    };
  }

  /**
   * Rig frontal Live2D de 9 capas independientes desde la ilustración neutra oficial.
   */
  private buildFrontNineLayerRig(img: HTMLImageElement, maxAnisotropy: number): void {
    const { canvas, topY, bottomY, centerX } = createCleanAlphaCanvas(img);
    const w = canvas.width;
    const h = canvas.height;
    const charHeightPx = Math.max(100, bottomY - topY);
    const mpp = this.height / charHeightPx;
    const sx = w / 896;
    const sy = h / 1200;

    // 1. Cabello trasero
    const backHairPart = extractMaskedTexture(
      canvas,
      Math.round(270 * sx),
      Math.round(140 * sy),
      Math.round(356 * sx),
      Math.round(470 * sy),
      maxAnisotropy,
      (gx, gy, data, offset) => {
        if (gy >= 274 * sy && gy <= 368 * sy && (gx < 358 * sx || gx > 538 * sx)) {
          data[offset + 3] = 0;
          return;
        }
        if (gy > 250 * sy && gy < 572 * sy && gx > 350 * sx && gx < 546 * sx) {
          if (data[offset + 3] < 200) {
            data[offset] = 74;
            data[offset + 1] = 56;
            data[offset + 2] = 52;
            data[offset + 3] = 255;
          }
        }
      }
    );
    this.backHairLayer = this.createLayer(
      this.frontRoot,
      backHairPart,
      448 * sx,
      200 * sy,
      -0.024,
      14,
      22,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      1
    );

    // 2. Brazo izquierdo y brazo derecho (descansan de forma natural junto al torso, con codo flexible)
    const buildArmLayer = (side: -1 | 1): DeformableLayer => {
      const x0 = side === -1 ? Math.round(8 * sx) : Math.round(520 * sx);
      const x1 = side === -1 ? Math.round(378 * sx) : Math.round(888 * sx);
      const y0 = Math.round(274 * sy);
      const y1 = Math.round(366 * sy);
      const pivotX = (side === -1 ? 368 : 528) * sx;
      const pivotY = 322 * sy;

      const part = extractMaskedTexture(
        canvas,
        x0,
        y0,
        x1 - x0,
        y1 - y0,
        maxAnisotropy,
        (gx, gy, data, offset) => {
          const dist = Math.hypot(gx - pivotX, gy - pivotY);
          const nearShoulder = side === -1 ? gx > pivotX - 4 * sx : gx < pivotX + 4 * sx;
          if (nearShoulder && dist > 34 * sx) {
            const fade = THREE.MathUtils.clamp(1 - (dist - 34 * sx) / (7 * sx), 0, 1);
            data[offset + 3] = Math.round(data[offset + 3] * fade);
          }
          if ((gy < 282 * sy || gy > 361 * sy) && (side === -1 ? gx > 336 * sx : gx < 560 * sx)) {
            data[offset + 3] = 0;
          }
        }
      );
      return this.createLayer(
        this.frontRoot,
        part,
        pivotX,
        pivotY,
        -0.014,
        22,
        8,
        mpp,
        centerX,
        bottomY,
        side === -1 ? 1.36 : -1.36,
        undefined,
        2
      );
    };
    this.leftArmLayer = buildArmLayer(-1);
    this.rightArmLayer = buildArmLayer(1);

    // 3 y 4. Piernas y pies (zapatos plataforma rosas con pivote en tobillos)
    const buildLegAndFoot = (
      side: -1 | 1
    ): { leg: DeformableLayer; foot: DeformableLayer } => {
      const midX = Math.round(centerX);
      const x0 = side === -1 ? Math.round(344 * sx) : midX;
      const x1 = side === -1 ? midX : Math.round(552 * sx);
      const hipX = (side === -1 ? 402 : 494) * sx;
      const hipY = 666 * sy;
      const ankleX = (side === -1 ? 412 : 484) * sx;
      const ankleY = 1092 * sy;

      const thighMinX = (side === -1 ? 358 : 454) * sx;
      const thighMaxX = (side === -1 ? 442 : 538) * sx;

      const legPart = extractMaskedTexture(
        canvas,
        x0,
        Math.round(648 * sy),
        x1 - x0,
        Math.round(1098 * sy) - Math.round(648 * sy),
        maxAnisotropy,
        (gx, gy, data, offset) => {
          if (gy <= 684 * sy) {
            if (gx >= thighMinX && gx <= thighMaxX) {
              if (data[offset + 3] < 220 || gy <= 676 * sy) {
                data[offset] = 247;
                data[offset + 1] = 216;
                data[offset + 2] = 204;
                data[offset + 3] = 255;
              }
            } else {
              data[offset + 3] = 0;
            }
          }
        }
      );

      const leg = this.createLayer(
        this.frontRoot,
        legPart,
        hipX,
        hipY,
        side === -1 ? -0.008 : -0.004,
        10,
        22,
        mpp,
        centerX,
        bottomY,
        0,
        undefined,
        3
      );

      const footPart = extractMaskedTexture(
        canvas,
        x0,
        Math.round(1082 * sy),
        x1 - x0,
        Math.min(h, bottomY + 3) - Math.round(1082 * sy),
        maxAnisotropy
      );

      const relFootY = (hipY - ankleY) * mpp;
      const foot = this.createLayer(
        leg.pivot,
        footPart,
        ankleX,
        ankleY,
        0.002,
        6,
        6,
        mpp,
        centerX,
        bottomY,
        0,
        relFootY,
        4
      );
      foot.pivot.position.x = (ankleX - hipX) * mpp;
      foot.basePosX = (ankleX - hipX) * mpp;

      return { leg, foot };
    };

    const leftLF = buildLegAndFoot(-1);
    this.leftLegLayer = leftLF.leg;
    this.leftFootLayer = leftLF.foot;

    const rightLF = buildLegAndFoot(1);
    this.rightLegLayer = rightLF.leg;
    this.rightFootLayer = rightLF.foot;

    // 5. Torso (cárdigan rosa pastel, cuello blanco de volantes, lazo rosa, botones y bolso)
    const torsoPart = extractMaskedTexture(
      canvas,
      Math.round(290 * sx),
      Math.round(268 * sy),
      Math.round(326 * sx),
      Math.round(322 * sy),
      maxAnisotropy,
      (gx, gy, data, offset) => {
        if (gy >= 278 * sy && gy <= 366 * sy && (gx < 368 * sx || gx > 528 * sx)) {
          data[offset + 3] = 0;
          return;
        }
        if (gx < 366 * sx && gy < 480 * sy) {
          data[offset + 3] = 0;
        }
        if (gx > 530 * sx && gy < 480 * sy) {
          data[offset + 3] = 0;
        }
      }
    );
    this.torsoLayer = this.createLayer(
      this.frontRoot,
      torsoPart,
      448 * sx,
      580 * sy,
      0.004,
      14,
      16,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      5
    );

    // 6. Falda plisada blanca
    const skirtPart = extractMaskedTexture(
      canvas,
      Math.round(308 * sx),
      Math.round(566 * sy),
      Math.round(280 * sx),
      Math.round(112 * sy),
      maxAnisotropy,
      (_gx, gy, data, offset) => {
        if (gy < 573 * sy) {
          const fade = THREE.MathUtils.clamp((gy - 566 * sy) / 7, 0, 1);
          data[offset + 3] = Math.round(data[offset + 3] * fade);
        }
      }
    );
    this.skirtLayer = this.createLayer(
      this.frontRoot,
      skirtPart,
      448 * sx,
      582 * sy,
      0.01,
      16,
      10,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      6
    );

    // 7. Cabeza y ojos + parpadeo suave alineado exactamente a (416, 197) y (483, 197)
    const headPart = extractMaskedTexture(
      canvas,
      Math.round(344 * sx),
      Math.max(0, topY - 4),
      Math.round(208 * sx),
      Math.round(284 * sy) - Math.max(0, topY - 4),
      maxAnisotropy
    );
    this.headLayer = this.createLayer(
      this.frontRoot,
      headPart,
      448 * sx,
      272 * sy,
      0.016,
      12,
      14,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      7
    );

    const blinkCanvas = document.createElement('canvas');
    blinkCanvas.width = 256;
    blinkCanvas.height = 128;
    const bCtx = blinkCanvas.getContext('2d')!;
    const drawEyeCover = (ex: number, ey: number) => {
      const grad = bCtx.createRadialGradient(ex, ey, 16, ex, ey, 44);
      grad.addColorStop(0, 'rgba(251, 229, 224, 1)');
      grad.addColorStop(0.74, 'rgba(251, 229, 224, 0.96)');
      grad.addColorStop(1, 'rgba(251, 229, 224, 0)');
      bCtx.fillStyle = grad;
      bCtx.beginPath();
      bCtx.ellipse(ex, ey, 43, 33, 0, 0, Math.PI * 2);
      bCtx.fill();

      bCtx.strokeStyle = '#362320';
      bCtx.lineWidth = 5;
      bCtx.lineCap = 'round';
      bCtx.beginPath();
      bCtx.arc(ex, ey + 6, 22, Math.PI * 1.14, Math.PI * 1.86);
      bCtx.stroke();
    };
    drawEyeCover(59, 64);
    drawEyeCover(204, 64);

    const blinkTex = new THREE.CanvasTexture(blinkCanvas);
    blinkTex.colorSpace = THREE.SRGBColorSpace;
    this.blinkMat = new THREE.MeshBasicMaterial({
      map: blinkTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const blinkGeo = new THREE.PlaneGeometry(118 * sx * mpp, 58 * sy * mpp);
    this.disposables.push(blinkTex, this.blinkMat, blinkGeo);

    this.blinkOverlayMesh = new THREE.Mesh(blinkGeo, this.blinkMat);
    this.blinkOverlayMesh.position.set(0, (272 * sy - 197 * sy) * mpp, 0.003);
    this.blinkOverlayMesh.renderOrder = 8;
    this.blinkOverlayMesh.visible = false;
    this.headLayer.pivot.add(this.blinkOverlayMesh);

    // 8. Cabello delantero + flequillo + pinza de gatito rosa
    const frontHairPart = extractMaskedTexture(
      canvas,
      Math.round(340 * sx),
      Math.max(0, topY - 4),
      Math.round(216 * sx),
      Math.round(560 * sy) - Math.max(0, topY - 4),
      maxAnisotropy,
      (gx, gy, data, offset) => {
        const inFaceBox = gx > 386 * sx && gx < 510 * sx && gy > 175 * sy && gy < 276 * sy;
        const inNeckChest = gx > 410 * sx && gx < 486 * sx && gy >= 276 * sy;
        const inLowerCenter = gx > 395 * sx && gx < 501 * sx && gy > 340 * sy;
        if (inFaceBox || inNeckChest || inLowerCenter) {
          data[offset + 3] = 0;
        }
      }
    );
    this.frontHairLayer = this.createLayer(
      this.frontRoot,
      frontHairPart,
      448 * sx,
      272 * sy,
      0.024,
      14,
      22,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      9
    );

    this.frontLayers = [
      this.backHairLayer,
      this.leftArmLayer,
      this.rightArmLayer,
      this.leftLegLayer,
      this.leftFootLayer,
      this.rightLegLayer,
      this.rightFootLayer,
      this.torsoLayer,
      this.skirtLayer,
      this.headLayer,
      this.frontHairLayer,
    ];
  }

  /**
   * Rig articulado para perfil izquierdo/derecho desde suzu_side_2d:
   * separa ambas piernas desde la cadera para caminar paso a paso y anima brazo, cabello y falda.
   */
  private buildSideArticulatedRig(img: HTMLImageElement, maxAnisotropy: number): void {
    const { canvas, topY, bottomY, centerX } = createCleanAlphaCanvas(img);
    const w = canvas.width;
    const h = canvas.height;
    const charHeightPx = Math.max(100, bottomY - topY);
    const mpp = this.height / charHeightPx;
    const sx = w / 896;
    const sy = h / 1200;
    this.sideSx = sx;
    this.sideSy = sy;

    const hipY = 612 * sy;

    const backLegPart = extractMaskedTexture(
      canvas,
      Math.round(446 * sx),
      Math.round(612 * sy),
      Math.round(240 * sx),
      Math.min(h, bottomY + 3) - Math.round(612 * sy),
      maxAnisotropy,
      (gx, gy, data, offset) => {
        if (gy <= 638 * sy) {
          if (gx >= 454 * sx && gx <= 515 * sx) {
            if (data[offset + 3] < 220 || gy <= 632 * sy) {
              data[offset] = 242;
              data[offset + 1] = 223;
              data[offset + 2] = 220;
              data[offset + 3] = 255;
            }
          } else {
            data[offset + 3] = 0;
          }
        }
      }
    );
    this.sideBackLeg = this.createLayer(
      this.sideRoot,
      backLegPart,
      462 * sx,
      hipY,
      -0.008,
      12,
      24,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      1
    );

    const frontLegPart = extractMaskedTexture(
      canvas,
      Math.round(238 * sx),
      Math.round(612 * sy),
      Math.round(216 * sx),
      Math.min(h, bottomY + 3) - Math.round(612 * sy),
      maxAnisotropy,
      (gx, gy, data, offset) => {
        if (gy <= 638 * sy) {
          if (gx >= 364 * sx && gx <= 428 * sx) {
            if (data[offset + 3] < 220 || gy <= 632 * sy) {
              data[offset] = 250;
              data[offset + 1] = 235;
              data[offset + 2] = 230;
              data[offset + 3] = 255;
            }
          } else {
            data[offset + 3] = 0;
          }
        }
      }
    );
    this.sideFrontLeg = this.createLayer(
      this.sideRoot,
      frontLegPart,
      432 * sx,
      hipY,
      -0.002,
      12,
      24,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      2
    );

    const upperPart = extractMaskedTexture(
      canvas,
      Math.round(290 * sx),
      Math.max(0, topY - 4),
      Math.round(335 * sx),
      Math.round(642 * sy) - Math.max(0, topY - 4),
      maxAnisotropy
    );
    this.sideUpper = this.createLayer(
      this.sideRoot,
      upperPart,
      448 * sx,
      580 * sy,
      0.006,
      20,
      26,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      3
    );

    this.sideLayers = [this.sideBackLeg, this.sideFrontLeg, this.sideUpper];
    this.sideRoot.visible = false;
  }

  /**
   * Rig articulado para espalda 2D desde suzu_back_2d:
   * separa ambas piernas desde la cadera y anima brazos, falda y cabello largo al caminar.
   */
  private buildBackArticulatedRig(img: HTMLImageElement, maxAnisotropy: number): void {
    const { canvas, topY, bottomY, centerX } = createCleanAlphaCanvas(img);
    const w = canvas.width;
    const h = canvas.height;
    const charHeightPx = Math.max(100, bottomY - topY);
    const mpp = this.height / charHeightPx;
    const sx = w / 896;
    const sy = h / 1200;
    this.backSx = sx;
    this.backSy = sy;

    const hipY = 620 * sy;
    const midX = Math.round(452 * sx);

    const leftLegPart = extractMaskedTexture(
      canvas,
      Math.round(358 * sx),
      Math.round(614 * sy),
      midX - Math.round(358 * sx),
      Math.min(h, bottomY + 3) - Math.round(614 * sy),
      maxAnisotropy,
      (gx, gy, data, offset) => {
        if (gy <= 636 * sy) {
          if (gx >= 370 * sx && gx <= 450 * sx) {
            if (data[offset + 3] < 220 || gy <= 630 * sy) {
              data[offset] = 250;
              data[offset + 1] = 235;
              data[offset + 2] = 230;
              data[offset + 3] = 255;
            }
          } else {
            data[offset + 3] = 0;
          }
        }
      }
    );
    this.backLeftLeg = this.createLayer(
      this.backRoot,
      leftLegPart,
      414 * sx,
      hipY,
      -0.006,
      10,
      22,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      1
    );

    const rightLegPart = extractMaskedTexture(
      canvas,
      midX,
      Math.round(614 * sy),
      Math.round(546 * sx) - midX,
      Math.min(h, bottomY + 3) - Math.round(614 * sy),
      maxAnisotropy,
      (gx, gy, data, offset) => {
        if (gy <= 636 * sy) {
          if (gx >= 456 * sx && gx <= 536 * sx) {
            if (data[offset + 3] < 220 || gy <= 630 * sy) {
              data[offset] = 250;
              data[offset + 1] = 235;
              data[offset + 2] = 230;
              data[offset + 3] = 255;
            }
          } else {
            data[offset + 3] = 0;
          }
        }
      }
    );
    this.backRightLeg = this.createLayer(
      this.backRoot,
      rightLegPart,
      486 * sx,
      hipY,
      -0.004,
      10,
      22,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      1
    );

    const upperPart = extractMaskedTexture(
      canvas,
      Math.round(306 * sx),
      Math.max(0, topY - 4),
      Math.round(290 * sx),
      Math.round(634 * sy) - Math.max(0, topY - 4),
      maxAnisotropy
    );
    this.backUpper = this.createLayer(
      this.backRoot,
      upperPart,
      448 * sx,
      580 * sy,
      0.006,
      20,
      26,
      mpp,
      centerX,
      bottomY,
      0,
      undefined,
      2
    );

    this.backLayers = [this.backLeftLeg, this.backRightLeg, this.backUpper];
    this.backRoot.visible = false;
  }

  public setAnimationMode(mode: SuzuAnimClipName | 'auto'): void {
    this.manualClipMode = mode;
  }

  public setRenderStyle(style: Suzu2DRenderStyle): void {
    this.renderStyle = style;
  }

  public faceCamera(cameraPosition: THREE.Vector3): void {
    this.root.getWorldPosition(_worldPos);
    const dx = cameraPosition.x - _worldPos.x;
    const dz = cameraPosition.z - _worldPos.z;
    if (dx * dx + dz * dz < 1e-6) return;

    const camToSuzuYaw = Math.atan2(dx, dz);
    this.billboardPivot.rotation.y = camToSuzuYaw - this.root.rotation.y;

    let rel = this.root.rotation.y - camToSuzuYaw;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    this.relTurnYaw = rel;
  }

  private setGroupOpacity(layers: DeformableLayer[], opacity: number): void {
    const clamped = THREE.MathUtils.clamp(opacity, 0, 1);
    const isSolid = clamped > 0.92;
    const casts = clamped >= 0.5;
    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      const mat = layer.material;
      mat.opacity = clamped;
      mat.alphaTest = isSolid ? 0.24 : 0.2;
      mat.depthWrite = isSolid;
      layer.mesh.castShadow = casts;
    }
  }

  private deformFrontRig(elapsed: number, moveFactor: number): void {
    const s = Math.sin(this.walkPhase);
    const c = Math.cos(this.walkPhase);

    // Parpadeo natural suave (apertura y cierre progresivo cada ~3 s)
    if (elapsed >= this.nextBlinkAt) {
      this.blinkEndAt = elapsed + 0.16;
      this.nextBlinkAt = elapsed + 2.8 + (elapsed % 1.9);
    }
    if (this.blinkOverlayMesh && this.blinkMat) {
      const remaining = this.blinkEndAt - elapsed;
      if (remaining > 0 && remaining <= 0.16) {
        const phase = 1 - remaining / 0.16;
        const blinkWeight = Math.sin(phase * Math.PI);
        const rigOpacity = this.frontLayers[0]?.material.opacity ?? 1;
        this.blinkOverlayMesh.visible = true;
        this.blinkMat.opacity = blinkWeight * rigOpacity;
      } else {
        this.blinkOverlayMesh.visible = false;
      }
    }

    // 1. Cabeza y flequillo
    const baseHeadTilt =
      Math.sin(elapsed * 1.15) * 0.025 * (1 - moveFactor) - s * 0.022 * moveFactor;
    const headTilt = THREE.MathUtils.lerp(baseHeadTilt, 0.075, this.waveBlend);
    const headShiftX = -s * 0.008 * moveFactor;
    const headBobY = Math.sin(elapsed * 2.1) * 0.004 * (1 - moveFactor);

    if (this.headLayer) {
      this.headLayer.pivot.rotation.z = headTilt;
      this.headLayer.pivot.position.x = this.headLayer.basePosX + headShiftX;
      this.headLayer.pivot.position.y = this.headLayer.basePosY + headBobY;
    }

    if (this.frontHairLayer) {
      this.frontHairLayer.pivot.rotation.z = headTilt * 0.9;
      this.frontHairLayer.pivot.position.x = this.frontHairLayer.basePosX + headShiftX;
      this.frontHairLayer.pivot.position.y = this.frontHairLayer.basePosY + headBobY;

      const posAttr = this.frontHairLayer.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = this.frontHairLayer.basePos;
      const halfH = this.frontHairLayer.heightMeters * 0.5;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const bx = base[idx];
        const by = base[idx + 1];
        const topNorm = THREE.MathUtils.clamp((halfH - by) / this.frontHairLayer.heightMeters, 0, 1);
        const strandW = smoothstep(0.36, 0.95, topNorm);
        const wave =
          Math.sin(elapsed * 2.4 - topNorm * 3.1) * 0.009 +
          Math.sin(this.walkPhase - topNorm * 2.2) * 0.016 * moveFactor;
        arr[idx] = bx + strandW * wave;
        arr[idx + 1] = by + strandW * Math.abs(c) * 0.006 * moveFactor;
        arr[idx + 2] = base[idx + 2];
      }
      posAttr.needsUpdate = true;
    }

    // 2. Cabello trasero (flujo en onda S independiente desde los hombros)
    if (this.backHairLayer) {
      this.backHairLayer.pivot.position.x = this.backHairLayer.basePosX + headShiftX * 0.7;
      this.backHairLayer.pivot.rotation.z = headTilt * 0.45;
      const posAttr = this.backHairLayer.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = this.backHairLayer.basePos;
      const halfH = this.backHairLayer.heightMeters * 0.5;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const bx = base[idx];
        const by = base[idx + 1];
        const topNorm = THREE.MathUtils.clamp((halfH - by) / this.backHairLayer.heightMeters, 0, 1);
        const tailW = smoothstep(0.24, 0.96, topNorm);
        const flow =
          Math.sin(elapsed * 2.1 - topNorm * 3.4) * 0.012 +
          Math.sin(this.walkPhase - topNorm * 2.5 - 0.5) * 0.022 * moveFactor;
        arr[idx] = bx + tailW * flow;
        arr[idx + 1] = by + tailW * Math.abs(c) * 0.01 * moveFactor;
        arr[idx + 2] = base[idx + 2] - tailW * 0.015 * moveFactor;
      }
      posAttr.needsUpdate = true;
    }

    // 3. Torso y caderas (trasferencia suave de peso y respiración)
    const hipShiftX = -s * 0.012 * moveFactor;
    if (this.torsoLayer) {
      this.torsoLayer.pivot.position.x = this.torsoLayer.basePosX + hipShiftX * 0.6;
      this.torsoLayer.pivot.rotation.z = -s * 0.022 * moveFactor + Math.sin(elapsed * 1.15) * 0.008;
      this.torsoLayer.pivot.rotation.y = 0;

      const posAttr = this.torsoLayer.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = this.torsoLayer.basePos;
      const halfH = this.torsoLayer.heightMeters * 0.5;
      const breath = Math.sin(elapsed * 2.1) * 0.003;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const by = base[idx + 1];
        const hNorm = (by + halfH) / this.torsoLayer.heightMeters;
        const chestW = smoothstep(0.25, 0.78, hNorm);
        arr[idx] = base[idx] * (1 + breath * 1.8 * chestW);
        arr[idx + 1] = by + chestW * breath;
        arr[idx + 2] = base[idx + 2];
      }
      posAttr.needsUpdate = true;
    }

    // 4. Falda plisada blanca (cintura fija y vuelo suave sobre las rodillas)
    if (this.skirtLayer) {
      this.skirtLayer.pivot.position.x = this.skirtLayer.basePosX + hipShiftX;
      this.skirtLayer.pivot.rotation.z = s * 0.032 * moveFactor;
      const posAttr = this.skirtLayer.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = this.skirtLayer.basePos;
      const halfH = this.skirtLayer.heightMeters * 0.5;
      const liftL = Math.max(0, c) * moveFactor;
      const liftR = Math.max(0, -c) * moveFactor;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const bx = base[idx];
        const by = base[idx + 1];
        const hemW = smoothstep(0.15, 0.96, (halfH - by) / this.skirtLayer.heightMeters);
        const sideLift = bx < 0 ? liftL * 0.012 : liftR * 0.012;
        const sway = -Math.sin(this.walkPhase - 0.6) * 0.018 * moveFactor + Math.sin(elapsed * 1.9) * 0.003;
        arr[idx] = bx + hemW * sway;
        arr[idx + 1] = by + hemW * sideLift;
        arr[idx + 2] = base[idx + 2] + hemW * (sideLift * 0.5);
      }
      posAttr.needsUpdate = true;
    }

    // 5. Brazos izquierdo y derecho con flexión orgánica en el codo y transición suave de saludo
    const deformArm = (
      layer: DeformableLayer | null,
      side: -1 | 1,
      swingPhase: number,
      waveAmount: number
    ) => {
      if (!layer) return;
      const posAttr = layer.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = layer.basePos;
      const halfW = layer.widthMeters * 0.5;

      const breathSwing = Math.sin(elapsed * 2.1 - 0.3) * 0.018 * (1 - moveFactor);
      const strideSwing = Math.sin(swingPhase) * 0.13 * moveFactor;
      const normalRotZ =
        layer.baseRotZ + (side === -1 ? -breathSwing : breathSwing) + strideSwing * 0.55;

      const forwardSwing = side === -1 ? Math.sin(swingPhase) : -Math.sin(swingPhase);
      const forearmLag = side === -1 ? Math.sin(swingPhase - 0.55) : -Math.sin(swingPhase - 0.55);
      const idleCurve = -0.032 * (1 - moveFactor);
      const walkCurve = -0.045 * moveFactor * Math.max(0, forwardSwing);

      const activeWave = side === 1 ? waveAmount : 0;
      layer.pivot.position.x = layer.basePosX + hipShiftX * 0.45;
      layer.pivot.rotation.z = THREE.MathUtils.lerp(normalRotZ, 0.12, activeWave);
      layer.pivot.rotation.x = 0;

      const waveOsc = Math.sin(elapsed * 6.4);
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const bx = base[idx];
        const armT =
          side === -1
            ? THREE.MathUtils.clamp((halfW - bx) / layer.widthMeters, 0, 1)
            : THREE.MathUtils.clamp((bx + halfW) / layer.widthMeters, 0, 1);
        const elbowW = smoothstep(0.32, 0.98, armT);

        const normDx =
          (side === -1 ? 1 : -1) * elbowW * (0.02 * Math.abs(forwardSwing) * moveFactor);
        const normDy = elbowW * (idleCurve + walkCurve - forearmLag * 0.025 * moveFactor);
        const normDz = elbowW * (0.022 * forwardSwing * moveFactor);

        const waveDx = -elbowW * (0.085 + waveOsc * 0.035);
        const waveDy = elbowW * (0.145 + waveOsc * 0.025);
        const waveDz = elbowW * 0.03;

        arr[idx] = bx + THREE.MathUtils.lerp(normDx, waveDx, activeWave);
        arr[idx + 1] = base[idx + 1] + THREE.MathUtils.lerp(normDy, waveDy, activeWave);
        arr[idx + 2] = base[idx + 2] + THREE.MathUtils.lerp(normDz, waveDz, activeWave);
      }
      posAttr.needsUpdate = true;
    };

    deformArm(this.leftArmLayer, -1, this.walkPhase, this.waveBlend);
    deformArm(this.rightArmLayer, 1, this.walkPhase, this.waveBlend);

    // 6 y 7. Piernas y pies frontales con flexión real de rodilla (sin abrir las piernas en tijera lateral)
    const deformFrontLeg = (
      leg: DeformableLayer | null,
      foot: DeformableLayer | null,
      side: -1 | 1,
      stepSin: number,
      stepLift: number
    ) => {
      if (!leg || !foot) return;
      const lift = stepLift * moveFactor;
      const forward = Math.max(0, stepSin) * moveFactor;
      const backward = Math.max(0, -stepSin) * moveFactor;

      leg.pivot.position.x = leg.basePosX + hipShiftX * 0.85;
      leg.pivot.position.y = leg.basePosY + lift * 0.044;
      leg.pivot.rotation.z = side * 0.012 - hipShiftX * 0.35;
      leg.pivot.rotation.x = 0;

      const legScaleY = 1 - lift * 0.055 - backward * 0.022;
      const legScaleX = 1 + forward * 0.035 - backward * 0.03;
      leg.pivot.scale.set(legScaleX, legScaleY, 1);

      // Flexión sutil de rodilla en el vértice de la pantorrilla (plana 2D sin cortar la falda)
      const posAttr = leg.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = leg.basePos;
      const halfH = leg.heightMeters * 0.5;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const by = base[idx + 1];
        const legT = THREE.MathUtils.clamp((halfH - by) / leg.heightMeters, 0, 1);
        const shinW = smoothstep(0.38, 0.95, legT);
        arr[idx] = base[idx] - side * shinW * lift * 0.014;
        arr[idx + 1] = by + shinW * lift * 0.012;
        arr[idx + 2] = base[idx + 2];
      }
      posAttr.needsUpdate = true;

      // Pie alineado exactamente al tobillo de la pierna deformada + inclinación 2D
      foot.pivot.position.x = foot.basePosX - side * lift * 0.014;
      foot.pivot.position.y = foot.basePosY + lift * 0.012;
      foot.pivot.rotation.z = side * lift * 0.1;
      foot.pivot.rotation.x = 0;
      foot.pivot.scale.set(1, 1 / Math.max(0.88, legScaleY), 1);
    };

    // En vista frontal: cuando s > 0, pierna izquierda avanza y derecha apoya
    deformFrontLeg(this.leftLegLayer, this.leftFootLayer, -1, s, Math.max(0, c));
    deformFrontLeg(this.rightLegLayer, this.rightFootLayer, 1, -s, Math.max(0, -c));
  }

  /**
   * Deforma y articula el rig 2D de perfil (ambas piernas caminan paso a paso + brazo + cabello + falda).
   */
  private deformSideRig(elapsed: number, moveFactor: number, mirrorX: boolean): void {
    this.sideRoot.scale.x = mirrorX ? -1 : 1;
    const s = Math.sin(this.walkPhase);
    const c = Math.cos(this.walkPhase);

    if (this.sideFrontLeg && this.sideBackLeg) {
      // Pierna delantera original es casi vertical y la trasera va inclinada hacia atrás (+0.30 rad):
      // equilibrar ambos ángulos para alternar pasos simétricos hacia delante y atrás sin saltar desde Idle.
      const frontAngle = (0.04 + s * 0.24) * moveFactor;
      const backAngle = (-0.16 - s * 0.24) * moveFactor;
      const liftFront = Math.max(0, c) * moveFactor;
      const liftBack = Math.max(0, -c) * moveFactor;

      const deformSideLeg = (leg: DeformableLayer, angle: number, lift: number) => {
        leg.pivot.rotation.z = angle;
        leg.pivot.position.y = leg.basePosY + lift * 0.045;
        const posAttr = leg.geometry.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const base = leg.basePos;
        const halfH = leg.heightMeters * 0.5;
        for (let i = 0; i < posAttr.count; i++) {
          const idx = i * 3;
          const by = base[idx + 1];
          const legT = THREE.MathUtils.clamp((halfH - by) / leg.heightMeters, 0, 1);
          const kneeBend = smoothstep(0.42, 0.96, legT);
          // Doblar pantorrilla ligeramente hacia atrás (+X en perfil mirando -X) al levantar el pie
          arr[idx] = base[idx] + kneeBend * lift * 0.042;
          arr[idx + 1] = by + kneeBend * lift * 0.022;
          arr[idx + 2] = base[idx + 2];
        }
        posAttr.needsUpdate = true;
      };

      deformSideLeg(this.sideFrontLeg, frontAngle, liftFront);
      deformSideLeg(this.sideBackLeg, backAngle, liftBack);
    }

    if (this.sideUpper) {
      const posAttr = this.sideUpper.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = this.sideUpper.basePos;
      const halfW = this.sideUpper.widthMeters * 0.5;
      const halfH = this.sideUpper.heightMeters * 0.5;

      const armSwing = s * 0.042 * moveFactor;
      const hairWave = Math.sin(elapsed * 2.3) * 0.01 + s * 0.022 * moveFactor;

      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const bx = base[idx];
        const by = base[idx + 1];
        const gx = this.sideUpper.partX0 + ((bx + halfW) / this.sideUpper.widthMeters) * this.sideUpper.partW;
        const gy = this.sideUpper.partY0 + ((halfH - by) / this.sideUpper.heightMeters) * this.sideUpper.partH;

        const armW =
          smoothstep(310 * this.sideSy, 620 * this.sideSy, gy) *
          (1 - smoothstep(420 * this.sideSx, 465 * this.sideSx, gx));
        const hairW =
          smoothstep(490 * this.sideSx, 580 * this.sideSx, gx) *
          smoothstep(240 * this.sideSy, 530 * this.sideSy, gy);
        const skirtW =
          smoothstep(545 * this.sideSy, 635 * this.sideSy, gy) *
          smoothstep(380 * this.sideSx, 430 * this.sideSx, gx);
        const headW = 1 - smoothstep(210 * this.sideSy, 280 * this.sideSy, gy);

        arr[idx] =
          base[idx] +
          armW * armSwing +
          hairW * (hairWave + 0.015 * moveFactor) +
          skirtW * (-s * 0.014 * moveFactor) +
          headW * (-Math.abs(c) * 0.008 * moveFactor);
        arr[idx + 1] =
          base[idx + 1] +
          armW * Math.abs(armSwing) * 0.25 +
          headW * Math.sin(elapsed * 2.1) * 0.003;
        arr[idx + 2] = base[idx + 2];
      }
      posAttr.needsUpdate = true;
    }
  }

  /**
   * Deforma y articula el rig 2D de espalda (piernas alternando paso, brazos, falda y cabello fluido).
   */
  private deformBackRig(elapsed: number, moveFactor: number): void {
    const s = Math.sin(this.walkPhase);
    const c = Math.cos(this.walkPhase);
    const hipShiftX = -s * 0.012 * moveFactor;

    const deformBackLeg = (
      leg: DeformableLayer | null,
      side: -1 | 1,
      stepSin: number,
      liftRaw: number
    ) => {
      if (!leg) return;
      const lift = liftRaw * moveFactor;
      const forward = Math.max(0, stepSin) * moveFactor;
      leg.pivot.position.x = leg.basePosX + hipShiftX * 0.85;
      leg.pivot.position.y = leg.basePosY + lift * 0.046;
      leg.pivot.rotation.z = side * 0.01 - hipShiftX * 0.35;
      leg.pivot.scale.set(1 + forward * 0.025, 1 - lift * 0.06, 1);

      const posAttr = leg.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = leg.basePos;
      const halfH = leg.heightMeters * 0.5;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const by = base[idx + 1];
        const legT = THREE.MathUtils.clamp((halfH - by) / leg.heightMeters, 0, 1);
        const ankleW = smoothstep(0.45, 0.96, legT);
        arr[idx] = base[idx] - side * ankleW * lift * 0.012;
        arr[idx + 1] = by + ankleW * lift * 0.018;
        arr[idx + 2] = base[idx + 2];
      }
      posAttr.needsUpdate = true;
    };

    deformBackLeg(this.backLeftLeg, -1, s, Math.max(0, c));
    deformBackLeg(this.backRightLeg, 1, -s, Math.max(0, -c));

    if (this.backUpper) {
      this.backUpper.pivot.position.x = this.backUpper.basePosX + hipShiftX * 0.6;
      this.backUpper.pivot.rotation.z = -s * 0.02 * moveFactor;

      const posAttr = this.backUpper.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = this.backUpper.basePos;
      const halfW = this.backUpper.widthMeters * 0.5;
      const halfH = this.backUpper.heightMeters * 0.5;

      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const bx = base[idx];
        const by = base[idx + 1];
        const gx = this.backUpper.partX0 + ((bx + halfW) / this.backUpper.widthMeters) * this.backUpper.partW;
        const gy = this.backUpper.partY0 + ((halfH - by) / this.backUpper.heightMeters) * this.backUpper.partH;

        const armW =
          smoothstep(300 * this.backSy, 610 * this.backSy, gy) *
          (gx < 448 * this.backSx
            ? 1 - smoothstep(355 * this.backSx, 385 * this.backSx, gx)
            : smoothstep(512 * this.backSx, 542 * this.backSx, gx));
        const armDir = gx < 448 * this.backSx ? s : -s;

        const hairW =
          smoothstep(220 * this.backSy, 520 * this.backSy, gy) *
          (1 - smoothstep(525 * this.backSy, 555 * this.backSy, gy)) *
          smoothstep(365 * this.backSx, 405 * this.backSx, gx) *
          (1 - smoothstep(495 * this.backSx, 535 * this.backSx, gx));

        const skirtW = smoothstep(535 * this.backSy, 630 * this.backSy, gy) * (1 - armW);
        const hairWave =
          Math.sin(elapsed * 2.2 - gy * 0.008) * 0.011 +
          Math.sin(this.walkPhase - gy * 0.006) * 0.018 * moveFactor;

        arr[idx] =
          base[idx] +
          hairW * hairWave +
          skirtW * (-s * 0.016 * moveFactor) +
          armW * (armDir * 0.012 * moveFactor);
        arr[idx + 1] =
          base[idx + 1] +
          armW * (armDir * 0.022 * moveFactor) +
          skirtW * (bx < 0 ? Math.max(0, c) : Math.max(0, -c)) * 0.01 * moveFactor;
        arr[idx + 2] = base[idx + 2];
      }
      posAttr.needsUpdate = true;
    }
  }

  public updateAnimation(dt: number, speedRatio: number, elapsed: number): void {
    let targetMove = THREE.MathUtils.clamp(speedRatio, 0, 1);
    let isWaving = false;

    if (this.manualClipMode === 'Idle') {
      targetMove = 0;
    } else if (this.manualClipMode === 'Walk') {
      targetMove = 0.52;
    } else if (this.manualClipMode === 'Run') {
      targetMove = 1.0;
    } else if (this.manualClipMode === 'Wave') {
      targetMove = 0;
      isWaving = true;
    }

    this.animBlend = THREE.MathUtils.damp(this.animBlend, targetMove, 10, dt);
    this.waveBlend = THREE.MathUtils.damp(this.waveBlend, isWaving ? 1 : 0, 9, dt);
    const moveFactor = this.animBlend;

    if (moveFactor > 0.02) {
      const cadence = THREE.MathUtils.lerp(6.8, 10.6, moveFactor);
      this.walkPhase += dt * cadence;
    } else {
      const nearestPi = Math.round(this.walkPhase / Math.PI) * Math.PI;
      this.walkPhase = THREE.MathUtils.damp(this.walkPhase, nearestPi, 10, dt);
    }

    const s = Math.sin(this.walkPhase);
    const c = Math.cos(this.walkPhase);

    // Rebote doble suave por cada paso (siempre apoyada sobre y >= 0) + respiración natural
    const walkBob = (1 - Math.cos(this.walkPhase * 2)) * 0.014 * moveFactor;
    const idleBreath = (Math.sin(elapsed * 2.1) * 0.5 + 0.5) * 0.005 * (1 - moveFactor);
    this.animPivot.position.y = walkBob + idleBreath;
    this.animPivot.rotation.z = s * 0.016 * moveFactor;

    const shadowScale = 1 - walkBob * 2.1;
    this.contactShadow.scale.set(shadowScale, shadowScale, 1);

    // Pesos de mezcla 360° suaves entre Frente (9 capas) / Perfil izq-der / Espalda
    const absRel = Math.abs(this.relTurnYaw);
    let wFront = 1;
    let wSide = 0;
    let wBack = 0;

    if (this.renderStyle === 'auto' && this.sideLayers.length > 0 && this.backLayers.length > 0) {
      const fadeFrontToSide = smoothstep(0.9, 1.06, absRel);
      const fadeSideToBack = smoothstep(2.12, 2.28, absRel);
      wFront = 1 - fadeFrontToSide;
      wSide = fadeFrontToSide * (1 - fadeSideToBack);
      wBack = fadeSideToBack;
    }

    this.frontRoot.visible = wFront > 0.02;
    this.sideRoot.visible = wSide > 0.02;
    this.backRoot.visible = wBack > 0.02;

    if (this.frontRoot.visible) {
      this.setGroupOpacity(this.frontLayers, wFront);
      this.deformFrontRig(elapsed, moveFactor);
    }
    if (this.sideRoot.visible) {
      this.setGroupOpacity(this.sideLayers, wSide);
      this.deformSideRig(elapsed, moveFactor, this.relTurnYaw >= 0);
    }
    if (this.backRoot.visible) {
      this.setGroupOpacity(this.backLayers, wBack);
      this.deformBackRig(elapsed, moveFactor);
    }

    // Sutil seguimiento corporal en 3D según la velocidad de giro
    this.animPivot.scale.x = 1 + Math.abs(c) * 0.006 * moveFactor;
  }

  public dispose(): void {
    this.disposed = true;
    this.disposables.forEach((d) => d.dispose());
  }
}
