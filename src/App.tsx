/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { InputManager } from './engine/InputManager';
import { SceneManager } from './engine/SceneManager';
import { GameHud } from './ui/GameHud';
import { HanamoriMapPreview } from './ui/HanamoriMapPreview';
import { MobileControls } from './ui/MobileControls';
import { IllustrationPreview } from './ui/IllustrationPreview';
import { Suzu360Preview } from './ui/Suzu360Preview';
import { QualityPreset } from './world/WorldConfig';

function detectInitialTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SceneManager | null>(null);

  const [viewMode, setViewMode] = useState<'blueprint' | 'stage1' | 'suzu360' | 'suzu2d'>('stage1');
  const [currentZone, setCurrentZone] = useState<string>('Paseo peatonal central');
  const [inputManager, setInputManager] = useState<InputManager | null>(null);
  const [quality, setQuality] = useState<QualityPreset>(() =>
    detectInitialTouchDevice() ? 'low' : 'medium'
  );
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() =>
    detectInitialTouchDevice()
  );
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const manager = new SceneManager({
      container,
      quality,
      onZoneChange: (zoneName) => setCurrentZone(zoneName),
      onContextLost: (lost) => setContextLost(lost),
    });

    sceneRef.current = manager;
    setInputManager(manager.getInputManager());

    return () => {
      sceneRef.current = null;
      setInputManager(null);
      manager.dispose();
    };
    // Inicializar una sola vez para no reiniciar el canvas ni la posición de Suzu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.setPaused(viewMode !== 'stage1');
  }, [viewMode]);

  const handleQualityChange = (next: QualityPreset) => {
    setQuality(next);
    sceneRef.current?.setQualityPreset(next);
  };

  const handleCenterCamera = () => {
    sceneRef.current?.resetCameraBehindSuzu();
  };

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#dbeeff]">
      {/* Contenedor dedicado exclusivamente para el lienzo WebGL (Etapa 1 conservada intacta) */}
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      <GameHud
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        currentZone={currentZone}
        quality={quality}
        onChangeQuality={handleQualityChange}
        showTouchControls={showTouchControls}
        onToggleTouchControls={() => setShowTouchControls((prev) => !prev)}
        onCenterCamera={handleCenterCamera}
      />

      {viewMode === 'blueprint' && (
        <HanamoriMapPreview onSwitchToStage1={() => setViewMode('stage1')} />
      )}

      {viewMode === 'suzu360' && (
        <Suzu360Preview onOpenHanamori={() => setViewMode('stage1')} />
      )}

      {viewMode === 'suzu2d' && (
        <IllustrationPreview onOpenHanamori={() => setViewMode('stage1')} />
      )}

      {viewMode === 'stage1' && showTouchControls && (
        <MobileControls
          inputManager={inputManager}
          onCenterCamera={handleCenterCamera}
        />
      )}

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f6eff2]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-[#e7d8df] bg-white p-6 shadow-md">
            <h2 className="font-display text-base font-bold text-[#2b2126]">
              Contexto gráfico WebGL pausado
            </h2>
            <p className="mt-2 text-xs text-[#6f5d66]">
              El navegador suspendió temporalmente los gráficos 3D. Espera un momento o recarga la
              página para continuar.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
