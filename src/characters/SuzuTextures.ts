import * as THREE from 'three';

/**
 * Crea la textura de sombra suave de contacto bajo los pies de Suzu en el suelo.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(35, 26, 32, 0.42)');
  grad.addColorStop(0.6, 'rgba(35, 26, 32, 0.16)');
  grad.addColorStop(1, 'rgba(35, 26, 32, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
