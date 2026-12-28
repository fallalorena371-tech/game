import * as THREE from 'three';
import { CollisionSystem } from '../engine/CollisionSystem';
import { InputManager } from '../engine/InputManager';

const _desiredPos = new THREE.Vector3();
const _resolvedPos = new THREE.Vector3();

/**
 * Cámara orbital en tercera persona detrás de Suzu.
 * Nunca usa vista cenital exclusiva ni perspectiva 2D lateral.
 */
export class CameraController {
  public readonly camera: THREE.PerspectiveCamera;
  private readonly collisions: CollisionSystem;

  private yaw = 0; // Orientación horizontal
  private pitch = 0.34; // Ángulo vertical (~19.5°, detrás y ligeramente elevado)
  private distance = 4.2;

  private targetYaw = 0;
  private targetPitch = 0.34;
  private targetDistance = 4.2;

  private readonly pivot = new THREE.Vector3();
  private readonly lookTarget = new THREE.Vector3();

  private readonly minPitch = 0.14; // ~8° sobre el horizonte
  private readonly maxPitch = 1.05; // ~60° máximo (nunca cenital)
  private readonly minDistance = 2.4;
  private readonly maxDistance = 7.4;

  constructor(aspect: number, collisions: CollisionSystem, initialPlayerYaw: number) {
    this.camera = new THREE.PerspectiveCamera(56, aspect, 0.1, 340);
    this.collisions = collisions;

    // Colocar inicialmente detrás de la espalda de Suzu
    const behindYaw = initialPlayerYaw + Math.PI;
    this.yaw = behindYaw;
    this.targetYaw = behindYaw;
  }

  public getYaw(): number {
    return this.yaw;
  }

  public snapToPlayer(playerPos: THREE.Vector3): void {
    this.pivot.set(playerPos.x, playerPos.y + 1.24, playerPos.z);
    this.lookTarget.copy(this.pivot);
    this.applyCameraTransform(1);
  }

  public alignBehindPlayer(playerYaw: number): void {
    const desired = playerYaw + Math.PI;
    let delta = desired - this.targetYaw;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    this.targetYaw += delta;
    this.targetPitch = 0.34;
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public update(dt: number, playerPos: THREE.Vector3, input: InputManager): void {
    const delta = input.consumeCameraDelta();
    this.targetYaw += delta.yawDelta;
    this.targetPitch = THREE.MathUtils.clamp(
      this.targetPitch + delta.pitchDelta,
      this.minPitch,
      this.maxPitch
    );
    this.targetDistance = THREE.MathUtils.clamp(
      this.targetDistance + delta.zoomDelta,
      this.minDistance,
      this.maxDistance
    );

    // Suavizado exponencial para giro, inclinación y zoom
    this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 16, dt);
    this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 16, dt);
    this.distance = THREE.MathUtils.damp(this.distance, this.targetDistance, 15, dt);

    // Seguimiento suave del punto de enfoque (altura de hombros de Suzu)
    const desiredPivotX = playerPos.x;
    const desiredPivotY = playerPos.y + 1.24;
    const desiredPivotZ = playerPos.z;

    this.pivot.x = THREE.MathUtils.damp(this.pivot.x, desiredPivotX, 11, dt);
    this.pivot.y = THREE.MathUtils.damp(this.pivot.y, desiredPivotY, 11, dt);
    this.pivot.z = THREE.MathUtils.damp(this.pivot.z, desiredPivotZ, 11, dt);

    this.applyCameraTransform(dt);
  }

  private applyCameraTransform(dt: number): void {
    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertOffset = Math.sin(this.pitch) * this.distance;

    _desiredPos.set(
      this.pivot.x + Math.sin(this.yaw) * horizDist,
      this.pivot.y + vertOffset,
      this.pivot.z + Math.cos(this.yaw) * horizDist
    );

    // Resolver colisiones para que la cámara no atraviese obstáculos ni el suelo
    this.collisions.resolveCameraPosition(this.pivot, _desiredPos, _resolvedPos);

    if (dt >= 1) {
      this.camera.position.copy(_resolvedPos);
    } else {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _resolvedPos.x, 18, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _resolvedPos.y, 18, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _resolvedPos.z, 18, dt);
    }

    this.lookTarget.set(this.pivot.x, this.pivot.y + 0.06, this.pivot.z);
    this.camera.lookAt(this.lookTarget);
  }
}
