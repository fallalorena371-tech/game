import * as THREE from 'three';
import { BoxCollider, WorldBounds } from '../world/WorldConfig';

const _rayDir = new THREE.Vector3();
const _testPoint = new THREE.Vector3();

/**
 * Sistema modular de colisiones para personaje y cámara.
 * Preparado para escalar en la Etapa 2 a edificios completos, muros y pisos de Hanamori.
 */
export class CollisionSystem {
  private colliders: BoxCollider[] = [];
  private bounds: WorldBounds;

  constructor(bounds: WorldBounds) {
    this.bounds = bounds;
  }

  public setBounds(bounds: WorldBounds): void {
    this.bounds = bounds;
  }

  public setColliders(colliders: BoxCollider[]): void {
    this.colliders = colliders;
  }

  public addCollider(collider: BoxCollider): void {
    this.colliders.push(collider);
  }

  /**
   * Resuelve el desplazamiento horizontal del personaje con deslizamiento suave
   * contra obstáculos (círculo vs caja AABB) y límites del escenario.
   */
  public resolveCharacterMovement(
    currentX: number,
    currentZ: number,
    deltaX: number,
    deltaZ: number,
    radius: number,
    characterHeight = 1.6
  ): { x: number; z: number; collided: boolean } {
    let nextX = currentX + deltaX;
    let nextZ = currentZ + deltaZ;
    let collided = false;

    // 1. Mantener dentro de los límites jugables
    const minX = this.bounds.minX + radius;
    const maxX = this.bounds.maxX - radius;
    const minZ = this.bounds.minZ + radius;
    const maxZ = this.bounds.maxZ - radius;

    if (nextX < minX) {
      nextX = minX;
      collided = true;
    } else if (nextX > maxX) {
      nextX = maxX;
      collided = true;
    }

    if (nextZ < minZ) {
      nextZ = minZ;
      collided = true;
    } else if (nextZ > maxZ) {
      nextZ = maxZ;
      collided = true;
    }

    // 2. Empujar suavemente fuera de cada obstáculo (2 pasadas para esquinas)
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.colliders.length; i++) {
        const box = this.colliders[i];
        if (box.minY >= characterHeight || box.maxY <= 0.05) {
          continue;
        }

        const closestX = THREE.MathUtils.clamp(nextX, box.minX, box.maxX);
        const closestZ = THREE.MathUtils.clamp(nextZ, box.minZ, box.maxZ);

        const distX = nextX - closestX;
        const distZ = nextZ - closestZ;
        const distSq = distX * distX + distZ * distZ;

        if (distSq < radius * radius) {
          collided = true;
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const overlap = radius - dist;
            nextX += (distX / dist) * overlap;
            nextZ += (distZ / dist) * overlap;
          } else {
            // Caso interior exacto: empujar hacia la cara más cercana
            const toMinX = Math.abs(nextX - box.minX);
            const toMaxX = Math.abs(box.maxX - nextX);
            const toMinZ = Math.abs(nextZ - box.minZ);
            const toMaxZ = Math.abs(box.maxZ - nextZ);
            const minEdge = Math.min(toMinX, toMaxX, toMinZ, toMaxZ);

            if (minEdge === toMinX) nextX = box.minX - radius;
            else if (minEdge === toMaxX) nextX = box.maxX + radius;
            else if (minEdge === toMinZ) nextZ = box.minZ - radius;
            else nextZ = box.maxZ + radius;
          }
        }
      }
    }

    return { x: nextX, z: nextZ, collided };
  }

  /**
   * Evita que la cámara en tercera persona atraviese obstáculos o el suelo.
   */
  public resolveCameraPosition(
    pivot: THREE.Vector3,
    desiredPos: THREE.Vector3,
    outPos: THREE.Vector3,
    minDistance = 1.15
  ): THREE.Vector3 {
    _rayDir.subVectors(desiredPos, pivot);
    const totalDist = _rayDir.length();
    if (totalDist < 0.001) {
      outPos.copy(desiredPos);
      return outPos;
    }
    _rayDir.divideScalar(totalDist);

    let allowedDist = totalDist;
    const steps = 10;
    const stepSize = totalDist / steps;

    for (let s = 1; s <= steps; s++) {
      const d = s * stepSize;
      _testPoint.copy(pivot).addScaledVector(_rayDir, d);

      // Evitar bajar por debajo del suelo
      if (_testPoint.y < 0.3) {
        allowedDist = Math.max(minDistance, (s - 1) * stepSize);
        break;
      }

      let hit = false;
      for (let i = 0; i < this.colliders.length; i++) {
        const box = this.colliders[i];
        if (box.blocksCamera === false) continue;
        const pad = 0.22;
        if (
          _testPoint.x >= box.minX - pad &&
          _testPoint.x <= box.maxX + pad &&
          _testPoint.y >= box.minY - pad &&
          _testPoint.y <= box.maxY + pad &&
          _testPoint.z >= box.minZ - pad &&
          _testPoint.z <= box.maxZ + pad
        ) {
          hit = true;
          break;
        }
      }

      if (hit) {
        allowedDist = Math.max(minDistance, (s - 0.6) * stepSize);
        break;
      }
    }

    outPos.copy(pivot).addScaledVector(_rayDir, allowedDist);
    if (outPos.y < 0.32) {
      outPos.y = 0.32;
    }
    return outPos;
  }
}
