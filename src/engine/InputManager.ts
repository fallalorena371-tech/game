export interface MoveIntent {
  x: number;
  y: number;
  sprint: boolean;
}

export interface CameraDelta {
  yawDelta: number;
  pitchDelta: number;
  zoomDelta: number;
}

/**
 * Gestor unificado de entrada para PC (teclado + ratón) y móvil (joystick + área táctil).
 */
export class InputManager {
  private keys = new Set<string>();
  private canvas: HTMLElement;

  // Estado del ratón (arrastre en el canvas)
  private isDraggingMouse = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  // Deltas acumulados para cámara
  private pendingYaw = 0;
  private pendingPitch = 0;
  private pendingZoom = 0;

  // Entrada táctil desde MobileControls
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;

  // Callbacks opcionales
  private onResetCameraCallback?: () => void;
  private enabled = true;

  private readonly handleKeyDown = (e: KeyboardEvent) => {
    if (!this.enabled) return;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
    ) {
      e.preventDefault();
    }
    this.keys.add(e.code);

    if (e.code === 'KeyR' && !e.repeat) {
      this.onResetCameraCallback?.();
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private readonly handleBlur = () => {
    this.resetTransientState();
  };

  private readonly handleVisibilityChange = () => {
    if (document.hidden) {
      this.resetTransientState();
    }
  };

  private readonly handleMouseDown = (e: MouseEvent) => {
    if (!this.enabled) return;
    // Botón izquierdo o derecho para girar cámara en PC
    if (e.button === 0 || e.button === 2) {
      this.isDraggingMouse = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }
  };

  private readonly handleMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement === this.canvas) {
      this.pendingYaw -= e.movementX * 0.0042;
      this.pendingPitch += e.movementY * 0.0034;
      return;
    }

    if (!this.isDraggingMouse) return;
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;

    this.pendingYaw -= dx * 0.0055;
    this.pendingPitch += dy * 0.0045;
  };

  private readonly handleMouseUp = () => {
    this.isDraggingMouse = false;
  };

  private readonly handleWheel = (e: WheelEvent) => {
    if (!this.enabled) return;
    e.preventDefault();
    let normalizedDelta = e.deltaY;
    if (e.deltaMode === 1) normalizedDelta *= 32;
    else if (e.deltaMode === 2) normalizedDelta *= 240;

    // Mayor sensibilidad y respuesta manteniendo suavidad sin saltos bruscos
    const step = Math.max(-1.6, Math.min(1.6, normalizedDelta * 0.0095));
    this.pendingZoom += step;
  };

  private readonly handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  constructor(canvas: HTMLElement, onResetCamera?: () => void) {
    this.canvas = canvas;
    this.onResetCameraCallback = onResetCamera;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private resetTransientState(): void {
    this.keys.clear();
    this.isDraggingMouse = false;
    this.pendingYaw = 0;
    this.pendingPitch = 0;
    this.pendingZoom = 0;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.resetTransientState();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
    }
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = x;
    this.touchMoveY = y;
  }

  public setTouchSprint(sprint: boolean): void {
    this.touchSprint = sprint;
  }

  public addTouchCameraDelta(dx: number, dy: number): void {
    this.pendingYaw -= dx * 0.0062;
    this.pendingPitch += dy * 0.005;
  }

  public addTouchZoomDelta(pinchDistanceDelta: number): void {
    // Separar dedos (pinchDistanceDelta > 0) acerca la cámara (reduce distancia)
    const step = Math.max(-1.2, Math.min(1.2, -pinchDistanceDelta * 0.024));
    this.pendingZoom += step;
  }

  public getMoveIntent(): MoveIntent {
    let kbX = 0;
    let kbY = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbY -= 1;

    const kbLen = Math.hypot(kbX, kbY);
    if (kbLen > 0.01) {
      return {
        x: kbX / kbLen,
        y: kbY / kbLen,
        sprint:
          this.keys.has('ShiftLeft') ||
          this.keys.has('ShiftRight') ||
          this.touchSprint,
      };
    }

    const touchLen = Math.hypot(this.touchMoveX, this.touchMoveY);
    if (touchLen > 0.05) {
      const clamped = Math.min(1, touchLen);
      return {
        x: (this.touchMoveX / touchLen) * clamped,
        y: (this.touchMoveY / touchLen) * clamped,
        sprint: this.touchSprint || clamped > 0.88,
      };
    }

    return { x: 0, y: 0, sprint: false };
  }

  public consumeCameraDelta(): CameraDelta {
    const result: CameraDelta = {
      yawDelta: this.pendingYaw,
      pitchDelta: this.pendingPitch,
      zoomDelta: this.pendingZoom,
    };
    this.pendingYaw = 0;
    this.pendingPitch = 0;
    this.pendingZoom = 0;
    return result;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }
}
