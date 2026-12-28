import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PlayerController } from '../characters/PlayerController';
import { SuzuLive2DModel } from '../characters/SuzuLive2DModel';
import { buildHanamoriWorld } from '../world/HanamoriWorld';
import {
  HANAMORI_BOUNDS,
  QualityPreset,
  getZoneAtPosition,
} from '../world/WorldConfig';
import { CameraController } from './CameraController';
import { CollisionSystem } from './CollisionSystem';
import { InputManager } from './InputManager';

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export interface SceneEngineOptions {
  container: HTMLElement;
  quality: QualityPreset;
  onZoneChange?: (zoneName: string) => void;
  onContextLost?: (lost: boolean) => void;
}

/**
 * Orquestador modular de la escena 3D de Hanamori (105 × 68 m).
 * Conserva intactos los sistemas aprobados de movimiento, cámara, zoom, controles y colisiones.
 */
export class SceneManager {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly isSoftwareGl: boolean;
  private readonly collisions: CollisionSystem;
  private readonly input: InputManager;
  private readonly suzu: SuzuLive2DModel;
  private readonly player: PlayerController;
  private readonly cameraController: CameraController;
  private readonly world: ReturnType<typeof buildHanamoriWorld>;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly envTexture: THREE.Texture;
  private readonly onZoneChange?: (zoneName: string) => void;

  private readonly clock = new THREE.Clock();
  private rafId = 0;
  private timeoutId = 0;
  private disposed = false;
  private paused = false;
  private lastZoneId = '';
  private lastShadowEnabled: boolean | null = null;
  private lastShadowSize = 0;
  private readonly onContextLost?: (lost: boolean) => void;

  constructor(options: SceneEngineOptions) {
    const { container, quality, onZoneChange, onContextLost } = options;
    this.onZoneChange = onZoneChange;
    this.onContextLost = onContextLost;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    // Escena y niebla suave de horizonte para transición natural con las colinas lejanas
    this.scene = new THREE.Scene();
    const skyColor = 0xdbeeff;
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.Fog(skyColor, 54, 155);

    // Iluminación ambiental PBR (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environment = this.envTexture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xf1f7ff, 0x94af84, 0.75);
    hemiLight.position.set(0, 40, 0);
    this.scene.add(hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4e2, 1.5);
    this.keyLight.position.set(20, 28, 16);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    this.keyLight.shadow.camera.left = -24;
    this.keyLight.shadow.camera.right = 24;
    this.keyLight.shadow.camera.top = 24;
    this.keyLight.shadow.camera.bottom = -24;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight(0xd4e6ff, 0.38);
    rimLight.position.set(-28, 16, -24);
    this.scene.add(rimLight);

    // Construcción modular de Hanamori (105 × 68 m = 7,140 m²) y colisiones
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.world = buildHanamoriWorld(maxAnisotropy);
    this.scene.add(this.world.group);

    this.collisions = new CollisionSystem(HANAMORI_BOUNDS);
    this.collisions.setColliders(this.world.colliders);

    // Modelo 2D de Suzu estilo Live2D por capas + ciclo 360° integrado en Hanamori
    this.suzu = new SuzuLive2DModel(maxAnisotropy);
    this.scene.add(this.suzu.root);

    this.player = new PlayerController(this.suzu, this.collisions);
    this.cameraController = new CameraController(
      width / height,
      this.collisions,
      this.player.getFacingYaw()
    );
    this.cameraController.snapToPlayer(this.player.getPosition());
    this.suzu.faceCamera(this.cameraController.camera.position);

    this.input = new InputManager(this.renderer.domElement, () => {
      this.cameraController.alignBehindPlayer(this.player.getFacingYaw());
    });

    this.applyQualityPreset(quality);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.cameraController.camera);
    }

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    window.addEventListener('resize', this.handleResize);
    this.updateZoneReadout();
    this.startLoop();
  }

  public getInputManager(): InputManager {
    return this.input;
  }

  public resetCameraBehindSuzu(): void {
    this.cameraController.alignBehindPlayer(this.player.getFacingYaw());
  }

  public setQualityPreset(preset: QualityPreset): void {
    this.applyQualityPreset(preset);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.input.setEnabled(!paused);
    if (!paused) {
      this.clock.getDelta();
    }
  }

  private applyQualityPreset(preset: QualityPreset): void {
    const prevShadowEnabled = this.lastShadowEnabled;
    let nextShadowEnabled = false;
    let nextShadowSize = 0;

    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      nextShadowEnabled = false;
    } else if (preset === 'low') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
      nextShadowEnabled = false;
    } else if (preset === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      nextShadowEnabled = true;
      nextShadowSize = 1024;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
      nextShadowEnabled = true;
      nextShadowSize = 2048;
    }

    this.renderer.shadowMap.enabled = nextShadowEnabled;
    this.keyLight.castShadow = nextShadowEnabled;

    if (nextShadowEnabled && nextShadowSize !== this.lastShadowSize) {
      if (this.keyLight.shadow.map) {
        this.keyLight.shadow.map.dispose();
        this.keyLight.shadow.map = null;
      }
      this.keyLight.shadow.mapSize.set(nextShadowSize, nextShadowSize);
      this.lastShadowSize = nextShadowSize;
    }

    if (prevShadowEnabled !== null && prevShadowEnabled !== nextShadowEnabled) {
      this.scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (let i = 0; i < mats.length; i++) {
          if (mats[i]) mats[i].needsUpdate = true;
        }
      });
    }

    this.lastShadowEnabled = nextShadowEnabled;
    this.renderer.shadowMap.needsUpdate = true;
  }

  private updateZoneReadout(): void {
    const pos = this.player.getPosition();
    const zone = getZoneAtPosition(pos.x, pos.z);
    if (zone && zone.id !== this.lastZoneId) {
      this.lastZoneId = zone.id;
      this.onZoneChange?.(zone.name);
    }
  }

  private readonly handleResize = () => {
    if (this.disposed) return;
    const parent = this.renderer.domElement.parentElement;
    if (!parent) return;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    this.cameraController.setAspect(width / height);
    this.renderer.setSize(width, height);
  };

  private readonly handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLost?.(true);
  };

  private readonly handleContextRestored = () => {
    this.onContextLost?.(false);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.timeoutId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.timeoutId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.timeoutId = window.setTimeout(cb, 80);
      }
    };
    this.timeoutId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      if (!this.paused) {
        const rawDt = this.clock.getDelta();
        const dt = Math.min(rawDt, 0.05);
        const elapsed = this.clock.elapsedTime;

        const pBefore = this.player.getPosition();
        this.cameraController.update(dt, pBefore, this.input);
        this.suzu.faceCamera(this.cameraController.camera.position);
        this.player.update(dt, elapsed, this.input, this.cameraController.getYaw());
        const p = this.player.getPosition();
        this.suzu.faceCamera(this.cameraController.camera.position);

        // Seguir a Suzu con el área de sombras para mantener definición en todo Hanamori
        if (this.keyLight.castShadow) {
          const snapX = Math.round(p.x * 2) / 2;
          const snapZ = Math.round(p.z * 2) / 2;
          this.keyLight.position.set(snapX + 20, 28, snapZ + 16);
          this.keyLight.target.position.set(snapX, 0, snapZ);
        }

        this.updateZoneReadout();

        this.renderer.render(this.scene, this.cameraController.camera);
      } else {
        this.clock.getDelta();
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.timeoutId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.input.dispose();
    this.suzu.dispose();
    this.world.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
