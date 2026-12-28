import * as THREE from 'three';
import { CollisionSystem } from '../engine/CollisionSystem';
import { InputManager } from '../engine/InputManager';
import { SuzuLive2DModel } from './SuzuLive2DModel';

/**
 * Controla el desplazamiento, giro hacia la dirección de movimiento y colisiones de Suzu.
 */
export class PlayerController {
  private readonly character: SuzuLive2DModel;
  private readonly collisions: CollisionSystem;

  private velocityX = 0;
  private velocityZ = 0;
  private facingYaw = 0; // 0 mira hacia +Z (adelante por defecto)

  private readonly walkSpeed = 3.35; // m/s
  private readonly runSpeed = 5.65; // m/s

  constructor(character: SuzuLive2DModel, collisions: CollisionSystem) {
    this.character = character;
    this.collisions = collisions;
    // Aparecer en el Paseo Peatonal Central frente a la entrada de la Zona Escolar
    this.character.root.position.set(-2.5, 0, 0);
    this.facingYaw = Math.PI; // Mirando al norte (-Z) hacia el portal escolar
    this.character.root.rotation.y = this.facingYaw;
  }

  public getPosition(): THREE.Vector3 {
    return this.character.root.position;
  }

  public getFacingYaw(): number {
    return this.facingYaw;
  }

  public update(
    dt: number,
    elapsed: number,
    input: InputManager,
    cameraYaw: number
  ): void {
    const intent = input.getMoveIntent();
    const hasInput = Math.hypot(intent.x, intent.y) > 0.02;

    let targetVx = 0;
    let targetVz = 0;

    if (hasInput) {
      // Dirección hacia delante de la cámara en el plano XZ: (-sin(yaw), -cos(yaw))
      const forwardX = -Math.sin(cameraYaw);
      const forwardZ = -Math.cos(cameraYaw);
      // Dirección derecha de la cámara: (cos(yaw), -sin(yaw))
      const rightX = Math.cos(cameraYaw);
      const rightZ = -Math.sin(cameraYaw);

      let moveDirX = forwardX * intent.y + rightX * intent.x;
      let moveDirZ = forwardZ * intent.y + rightZ * intent.x;

      const len = Math.hypot(moveDirX, moveDirZ);
      if (len > 1e-5) {
        moveDirX /= len;
        moveDirZ /= len;
      }

      const inputMagnitude = Math.min(1, Math.hypot(intent.x, intent.y));
      const speed = (intent.sprint ? this.runSpeed : this.walkSpeed) * inputMagnitude;
      targetVx = moveDirX * speed;
      targetVz = moveDirZ * speed;
    }

    // Suavizado exponencial independiente de FPS
    const accelLambda = hasInput ? 13 : 15;
    this.velocityX = THREE.MathUtils.damp(this.velocityX, targetVx, accelLambda, dt);
    this.velocityZ = THREE.MathUtils.damp(this.velocityZ, targetVz, accelLambda, dt);

    const currentSpeed = Math.hypot(this.velocityX, this.velocityZ);
    if (currentSpeed > 0.015) {
      const dx = this.velocityX * dt;
      const dz = this.velocityZ * dt;

      const resolved = this.collisions.resolveCharacterMovement(
        this.character.root.position.x,
        this.character.root.position.z,
        dx,
        dz,
        this.character.radius,
        this.character.height
      );

      this.character.root.position.x = resolved.x;
      this.character.root.position.z = resolved.z;

      // Girar suavemente hacia la dirección del desplazamiento
      if (hasInput) {
        const targetYaw = Math.atan2(targetVx, targetVz);
        let deltaAngle = targetYaw - this.facingYaw;
        while (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
        while (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;
        this.facingYaw += deltaAngle * (1 - Math.exp(-12 * dt));
        this.character.root.rotation.y = this.facingYaw;
      }
    } else {
      this.velocityX = 0;
      this.velocityZ = 0;
    }

    // Mantener pies firmemente sobre el suelo (y = 0)
    this.character.root.position.y = 0;

    const speedRatio = currentSpeed / this.runSpeed;
    this.character.updateAnimation(dt, speedRatio, elapsed);
  }
}
