import React, { useEffect, useRef, useState } from 'react';
import { Compass, Footprints } from 'lucide-react';
import { InputManager } from '../engine/InputManager';

interface MobileControlsProps {
  inputManager: InputManager | null;
  onCenterCamera: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  inputManager,
  onCenterCamera,
}) => {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isRunning, setIsRunning] = useState(false);

  const stickPointerId = useRef<number | null>(null);
  const stickCenter = useRef({ x: 0, y: 0 });
  const camPointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDist = useRef<number | null>(null);

  const maxRadius = 38;

  useEffect(() => {
    return () => {
      inputManager?.setTouchMove(0, 0);
      inputManager?.setTouchSprint(false);
    };
  }, [inputManager]);

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== null) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    stickPointerId.current = e.pointerId;

    const rect = e.currentTarget.getBoundingClientRect();
    stickCenter.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const resetStick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    stickPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    inputManager?.setTouchMove(0, 0);
  };

  const updateStick = (clientX: number, clientY: number) => {
    const dx = clientX - stickCenter.current.x;
    const dy = clientY - stickCenter.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);

    const clampedX = Math.cos(angle) * clampedDist;
    const clampedY = Math.sin(angle) * clampedDist;
    setKnobOffset({ x: clampedX, y: clampedY });

    const normX = clampedX / maxRadius;
    const normY = clampedY / maxRadius;
    // Arriba en pantalla (normY negativo) equivale a avanzar (+Y)
    inputManager?.setTouchMove(normX, -normY);
  };

  const getPinchDistance = (): number | null => {
    const pts = Array.from(camPointers.current.values());
    if (pts.length < 2) return null;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  };

  const handleCameraDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (camPointers.current.size >= 2) return;
    camPointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
    if (camPointers.current.size === 2) {
      lastPinchDist.current = getPinchDistance();
    }
  };

  const handleCameraMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const prev = camPointers.current.get(e.pointerId);
    if (!prev) return;

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    camPointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (camPointers.current.size === 1) {
      inputManager?.addTouchCameraDelta(dx, dy);
    } else if (camPointers.current.size >= 2) {
      const currentDist = getPinchDistance();
      if (currentDist !== null && lastPinchDist.current !== null) {
        inputManager?.addTouchZoomDelta(currentDist - lastPinchDist.current);
      }
      lastPinchDist.current = currentDist;
    }
  };

  const handleCameraUp = (e: React.PointerEvent<HTMLDivElement>) => {
    camPointers.current.delete(e.pointerId);
    if (camPointers.current.size < 2) {
      lastPinchDist.current = null;
    }
  };

  const toggleSprint = () => {
    const next = !isRunning;
    setIsRunning(next);
    inputManager?.setTouchSprint(next);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Zona táctil derecha para girar cámara y hacer zoom con dos dedos */}
      <div
        aria-label="Área táctil para girar cámara y zoom"
        className="pointer-events-auto touch-none absolute top-16 right-0 bottom-0 left-[44%]"
        onPointerDown={handleCameraDown}
        onPointerMove={handleCameraMove}
        onPointerUp={handleCameraUp}
        onPointerCancel={handleCameraUp}
        onLostPointerCapture={handleCameraUp}
      />

      {/* Joystick virtual inferior izquierdo */}
      <div
        aria-label="Joystick de movimiento"
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        onLostPointerCapture={resetStick}
        className="pointer-events-auto touch-none absolute bottom-6 left-5 flex h-28 w-28 items-center justify-center rounded-full border border-white/60 bg-[#2b2429]/45 shadow-md"
      >
        <div className="h-16 w-16 rounded-full border border-white/25" />
        <div
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className="absolute h-11 w-11 rounded-full border border-white/80 bg-[#f6c4d5]/95 shadow"
        />
      </div>

      {/* Botones táctiles compactos inferior derecho */}
      <div className="pointer-events-auto absolute right-5 bottom-6 flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleSprint}
          className={`flex h-12 min-w-12 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            isRunning
              ? 'border-[#e49ab4] bg-[#e49ab4] text-[#23191e]'
              : 'border-white/50 bg-[#2b2429]/75 text-white'
          }`}
        >
          <Footprints className="h-4 w-4" />
          <span>{isRunning ? 'Trote' : 'Caminar'}</span>
        </button>

        <button
          type="button"
          onClick={onCenterCamera}
          aria-label="Centrar cámara detrás de Suzu"
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/50 bg-[#2b2429]/75 text-white active:bg-[#3d333a]"
        >
          <Compass className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
