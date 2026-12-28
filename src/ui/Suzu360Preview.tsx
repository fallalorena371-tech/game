import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Eye, Layers, Play, RotateCw } from 'lucide-react';
import {
  Suzu2DRenderStyle,
  SuzuAnimClipName,
  SuzuLive2DModel,
} from '../characters/SuzuLive2DModel';

export type Camera360Preset = 'three_quarter' | 'front' | 'left' | 'back' | 'right' | 'face';

interface Suzu360PreviewProps {
  onOpenHanamori: () => void;
}

const CAMERA_PRESETS: Record<
  Camera360Preset,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  three_quarter: { label: 'Tres cuartos', pos: [-1.42, 1.02, 1.92], target: [0, 0.85, 0] },
  front: { label: 'Frontal', pos: [0, 0.94, 2.38], target: [0, 0.85, 0] },
  left: { label: 'Izquierda', pos: [2.38, 0.94, 0], target: [0, 0.85, 0] },
  back: { label: 'Espalda', pos: [0, 0.94, -2.38], target: [0, 0.85, 0] },
  right: { label: 'Derecha', pos: [-2.38, 0.94, 0], target: [0, 0.85, 0] },
  face: { label: 'Rostro', pos: [0.34, 1.44, 0.68], target: [0, 1.4, 0.02] },
};

const ANIM_OPTIONS: Array<{ id: SuzuAnimClipName; label: string }> = [
  { id: 'Walk', label: 'Caminar' },
  { id: 'Run', label: 'Trotar' },
  { id: 'Idle', label: 'Reposo' },
  { id: 'Wave', label: 'Saludo' },
];

function detectSoftwareWebGL(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export const Suzu360Preview: React.FC<Suzu360PreviewProps> = ({ onOpenHanamori }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const suzuRef = useRef<SuzuLive2DModel | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraAnimRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  });

  const autoRotateRef = useRef<boolean>(true);
  const [preset, setPreset] = useState<Camera360Preset>('three_quarter');
  const [animName, setAnimName] = useState<SuzuAnimClipName>('Walk');
  const [renderStyle, setRenderStyle] = useState<Suzu2DRenderStyle>('auto');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgColor = 0xf8eef3;
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.Fog(bgColor, 10, 26);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xfff9fc, 0xceb8c4, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6ec, 1.35);
    keyLight.position.set(2.4, 3.8, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -1.6;
    keyLight.shadow.camera.right = 1.6;
    keyLight.shadow.camera.top = 2.2;
    keyLight.shadow.camera.bottom = -0.6;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbe8ff, 0.45);
    rimLight.position.set(-2.5, 2.1, -2.8);
    scene.add(rimLight);

    // Base circular sutil de estudio
    const floorGeo = new THREE.CircleGeometry(4.2, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xfaf4f7,
      roughness: 0.92,
      metalness: 0.0,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const ringGeo = new THREE.RingGeometry(0.68, 0.71, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe3bfd0,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.004;
    scene.add(ringMesh);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const suzu = new SuzuLive2DModel(maxAniso);
    suzu.setAnimationMode('Walk');
    scene.add(suzu.root);
    suzuRef.current = suzu;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    const initPreset = CAMERA_PRESETS.three_quarter;
    camera.position.set(...initPreset.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.55;
    controls.maxDistance = 4.5;
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 1.65;
    controls.addEventListener('start', () => {
      cameraAnimRef.current.active = false;
    });
    controls.update();
    controlsRef.current = controls;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        timeoutId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      suzu.faceCamera(camera.position);
      suzu.updateAnimation(dt, 0.5, elapsed);

      if (cameraAnimRef.current.active) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraAnimRef.current.pos.x,
          9,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraAnimRef.current.pos.y,
          9,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraAnimRef.current.pos.z,
          9,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          cameraAnimRef.current.target.x,
          9,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          cameraAnimRef.current.target.y,
          9,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          cameraAnimRef.current.target.z,
          9,
          dt
        );
        if (
          camera.position.distanceTo(cameraAnimRef.current.pos) < 0.008 &&
          controls.target.distanceTo(cameraAnimRef.current.target) < 0.008
        ) {
          cameraAnimRef.current.active = false;
        }
      }

      controls.autoRotate = !isSoftwareGl && autoRotateRef.current && !cameraAnimRef.current.active;
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      suzu.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleSelectPreset = (next: Camera360Preset) => {
    setPreset(next);
    const p = CAMERA_PRESETS[next];
    cameraAnimRef.current.pos.set(...p.pos);
    cameraAnimRef.current.target.set(...p.target);
    cameraAnimRef.current.active = true;
  };

  const handleSelectAnim = (next: SuzuAnimClipName) => {
    setAnimName(next);
    suzuRef.current?.setAnimationMode(next);
  };

  const handleSelectStyle = (next: Suzu2DRenderStyle) => {
    setRenderStyle(next);
    suzuRef.current?.setRenderStyle(next);
  };

  const handleToggleRotate = () => {
    setAutoRotate((prev) => {
      const next = !prev;
      autoRotateRef.current = next;
      return next;
    });
  };

  return (
    <section className="fixed inset-0 z-20 bg-[#f8eef3]">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Dock inferior colapsable para cámara 360° y animaciones sin tapar a Suzu */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 z-30 flex w-[94vw] max-w-[820px] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 flex items-center gap-1 rounded-lg border border-[#e7d8df] bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#4a3b42] shadow-sm hover:bg-white"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Mostrar controles 360°</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Ocultar controles</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto flex w-full flex-col gap-2 rounded-2xl border border-[#e7d8df] bg-white/95 p-3 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 flex items-center gap-1 text-[11px] font-semibold text-[#6f5d66]">
                  <Eye className="h-3.5 w-3.5" />
                  Cámara 360°
                </span>
                {(Object.keys(CAMERA_PRESETS) as Camera360Preset[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPreset(key)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      preset === key
                        ? 'bg-[#2b2126] text-white'
                        : 'border border-[#e7d8df] bg-[#fdf9fb] text-[#4a3b42] hover:bg-[#f7e4ec]'
                    }`}
                  >
                    {CAMERA_PRESETS[key].label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleRotate}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    autoRotate
                      ? 'bg-[#d66b93] text-white'
                      : 'border border-[#e7d8df] bg-white text-[#4a3b42] hover:bg-[#faf3f6]'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Giro 360°</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenHanamori}
                  className="rounded-lg border border-[#e7d8df] bg-white px-2.5 py-1 text-xs font-semibold text-[#2b2126] hover:bg-[#faf3f6] whitespace-nowrap"
                >
                  Ir a Hanamori
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e4ea] pt-2">
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 flex items-center gap-1 text-[11px] font-semibold text-[#6f5d66]">
                  <Play className="h-3.5 w-3.5" />
                  Movimiento
                </span>
                {ANIM_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectAnim(opt.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      animName === opt.id
                        ? 'bg-[#2b2126] text-white'
                        : 'border border-[#e7d8df] bg-[#fdf9fb] text-[#4a3b42] hover:bg-[#f7e4ec]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 flex items-center gap-1 text-[11px] font-semibold text-[#6f5d66]">
                  <Layers className="h-3.5 w-3.5" />
                  Estilo 2D
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectStyle('auto')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    renderStyle === 'auto'
                      ? 'bg-[#2b2126] text-white'
                      : 'border border-[#e7d8df] bg-[#fdf9fb] text-[#4a3b42] hover:bg-[#f7e4ec]'
                  }`}
                >
                  Poses 360°
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectStyle('layers9')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    renderStyle === 'layers9'
                      ? 'bg-[#2b2126] text-white'
                      : 'border border-[#e7d8df] bg-[#fdf9fb] text-[#4a3b42] hover:bg-[#f7e4ec]'
                  }`}
                >
                  9 Capas Live2D
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
