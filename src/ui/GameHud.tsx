import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Compass, HelpCircle, Smartphone, SlidersHorizontal, X } from 'lucide-react';
import { QualityPreset } from '../world/WorldConfig';

interface GameHudProps {
  viewMode: 'blueprint' | 'stage1' | 'suzu360' | 'suzu2d';
  onChangeViewMode: (mode: 'blueprint' | 'stage1' | 'suzu360' | 'suzu2d') => void;
  currentZone: string;
  quality: QualityPreset;
  onChangeQuality: (preset: QualityPreset) => void;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onCenterCamera: () => void;
}

const QUALITY_LABELS: Record<QualityPreset, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
};

const QUALITY_ORDER: QualityPreset[] = ['medium', 'high', 'low'];

export const GameHud: React.FC<GameHudProps> = ({
  viewMode,
  onChangeViewMode,
  currentZone,
  quality,
  onChangeQuality,
  showTouchControls,
  onToggleTouchControls,
  onCenterCamera,
}) => {
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [barCollapsed, setBarCollapsed] = useState(false);

  useEffect(() => {
    if (!showHelpModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowHelpModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showHelpModal]);

  const cycleQuality = () => {
    const idx = QUALITY_ORDER.indexOf(quality);
    const next = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length];
    onChangeQuality(next);
  };

  return (
    <>
      {/* Barra superior compacta sin bloquear la vista central */}
      <header className="pointer-events-none fixed top-0 right-0 left-0 z-30 flex flex-wrap items-start justify-between gap-2 px-3 pt-3 sm:gap-3 sm:px-5 sm:pt-4">
        <div className="pointer-events-auto rounded-xl border border-[#e7d8df] bg-white/94 px-3.5 py-2 shadow-sm">
          <h1 className="font-display text-sm font-bold tracking-tight text-[#2b2126] sm:text-base whitespace-nowrap">
            LILI: MI VIDA, MIS AVENTURAS
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#6f5d66]">
            <span>
              {viewMode === 'blueprint'
                ? 'Plano 105 × 68 m'
                : viewMode === 'suzu360'
                  ? 'Cámara 360° · Modelo animado'
                  : viewMode === 'suzu2d'
                    ? 'Lámina de referencia 2D'
                    : currentZone}
            </span>
            <span aria-hidden="true">·</span>
            <span>Three.js</span>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <div className="flex items-center rounded-xl border border-[#e7d8df] bg-white/94 p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => onChangeViewMode('stage1')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'stage1'
                  ? 'bg-[#2b2126] text-white'
                  : 'text-[#5c4c54] hover:text-[#2b2126]'
              }`}
            >
              Hanamori 3D
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('suzu360')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'suzu360'
                  ? 'bg-[#2b2126] text-white'
                  : 'text-[#5c4c54] hover:text-[#2b2126]'
              }`}
            >
              Cámara 360°
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('suzu2d')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'suzu2d'
                  ? 'bg-[#2b2126] text-white'
                  : 'text-[#5c4c54] hover:text-[#2b2126]'
              }`}
            >
              Lámina 2D
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('blueprint')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'blueprint'
                  ? 'bg-[#2b2126] text-white'
                  : 'text-[#5c4c54] hover:text-[#2b2126]'
              }`}
            >
              Plano 105×68m
            </button>
          </div>

          {viewMode === 'stage1' && (
            <>
              <button
                type="button"
                onClick={onCenterCamera}
                title="Centrar cámara detrás de Suzu (tecla R)"
                className="flex h-9 items-center gap-1.5 rounded-xl border border-[#e7d8df] bg-white/92 px-2.5 text-xs font-medium text-[#2b2126] shadow-sm transition-colors hover:bg-[#faf3f6] whitespace-nowrap shrink-0"
              >
                <Compass className="h-3.5 w-3.5 text-[#b56384]" />
                <span className="hidden md:inline">Centrar</span>
              </button>

              <button
                type="button"
                onClick={cycleQuality}
                title="Cambiar calidad gráfica"
                className="flex h-9 items-center gap-1.5 rounded-xl border border-[#e7d8df] bg-white/92 px-2.5 text-xs font-medium text-[#2b2126] shadow-sm transition-colors hover:bg-[#faf3f6] whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#b56384]" />
                <span>{QUALITY_LABELS[quality]}</span>
              </button>

              <button
                type="button"
                onClick={onToggleTouchControls}
                title="Mostrar u ocultar controles táctiles"
                className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 ${
                  showTouchControls
                    ? 'border-[#d68aa8] bg-[#f7e4ec] text-[#2b2126]'
                    : 'border-[#e7d8df] bg-white/92 text-[#2b2126] hover:bg-[#faf3f6]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5 text-[#b56384]" />
                <span className="hidden sm:inline">Táctil</span>
              </button>

              <button
                type="button"
                onClick={() => setShowHelpModal((v) => !v)}
                aria-label="Ver guía de controles y estado de etapa"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e7d8df] bg-white/92 text-[#2b2126] shadow-sm transition-colors hover:bg-[#faf3f6] shrink-0"
              >
                <HelpCircle className="h-4 w-4 text-[#b56384]" />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Barra inferior colapsable para PC */}
      {viewMode === 'stage1' && !showTouchControls && (
        <div className="pointer-events-none fixed right-0 bottom-3 left-0 z-20 hidden justify-center sm:flex">
          <div className="pointer-events-auto flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => setBarCollapsed((c) => !c)}
              className="flex items-center gap-1 rounded-lg border border-[#e7d8df] bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-[#5c4c54] shadow-sm hover:bg-white"
            >
              {barCollapsed ? (
                <>
                  <ChevronUp className="h-3 w-3" />
                  <span>Controles</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" />
                  <span>Ocultar guía</span>
                </>
              )}
            </button>

            {!barCollapsed && (
              <div className="rounded-xl border border-[#e7d8df] bg-white/92 px-4 py-2 text-xs text-[#4a3b42] shadow-sm whitespace-nowrap">
                <span className="font-semibold text-[#2b2126]">WASD / Flechas</span> Mover
                <span className="mx-2 text-[#c8b6bf]">·</span>
                <span className="font-semibold text-[#2b2126]">Shift</span> Trotar
                <span className="mx-2 text-[#c8b6bf]">·</span>
                <span className="font-semibold text-[#2b2126]">Arrastrar ratón</span> Girar cámara
                <span className="mx-2 text-[#c8b6bf]">·</span>
                <span className="font-semibold text-[#2b2126]">Rueda</span> Zoom
                <span className="mx-2 text-[#c8b6bf]">·</span>
                <span className="font-semibold text-[#2b2126]">R</span> Centrar
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal informativo breve de Etapa 1 */}
      {showHelpModal && (
        <div
          onClick={() => setShowHelpModal(false)}
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/35 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#e7d8df] bg-white p-5 text-[#2b2126] shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold">
                  Hanamori Etapa 2 — Controles y alcance
                </h2>
                <p className="mt-0.5 text-xs text-[#6f5d66]">
                  LILI: MI VIDA, MIS AVENTURAS
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                aria-label="Cerrar"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6f5d66] hover:bg-[#f6eff2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#4a3b42]">
              <div>
                <p className="font-semibold text-[#2b2126]">Controles en PC</p>
                <p className="mt-0.5">
                  Usa <strong>WASD</strong> o las <strong>flechas</strong> para caminar,{' '}
                  <strong>Shift</strong> para trotar, arrastra con el <strong>ratón</strong> para
                  girar la cámara, usa la <strong>rueda</strong> para acercar o alejar y pulsa{' '}
                  <strong>R</strong> para centrar la cámara detrás de Suzu.
                </p>
              </div>

              <div>
                <p className="font-semibold text-[#2b2126]">Controles en móvil / tablet</p>
                <p className="mt-0.5">
                  Usa el joystick inferior izquierdo para caminar en cualquier dirección y desliza
                  el dedo por el lado derecho de la pantalla para girar la cámara.
                </p>
              </div>

              <div className="rounded-xl border border-[#f0dce5] bg-[#fdf6f9] p-3">
                <p className="font-semibold text-[#2b2126]">Estado de la Etapa 2</p>
                <p className="mt-1">
                  Ya puedes recorrer <strong>Hanamori (105 × 68 m · 7,140 m²)</strong> con{' '}
                  <strong>Suzu en 2D animada estilo Live2D</strong> sobre{' '}
                  <strong>Three.js (WebGL)</strong>: 9 capas articuladas (cabeza, cabello trasero y
                  delantero, torso, brazos, falda, piernas y pies), ciclo de caminar, vistas 360°
                  (frente, perfil y espalda) e inspección completa desde{' '}
                  <strong>Cámara 360°</strong> y <strong>Lámina 2D</strong>.
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="rounded-xl bg-[#2b2126] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3f3238]"
              >
                Continuar probando
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
