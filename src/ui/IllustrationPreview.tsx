import React, { useState } from 'react';
import { Download, Maximize2, ZoomIn } from 'lucide-react';
import suzuWalkAUrl from '../assets/images/suzu_walk_pose_1796684355513.jpg';
import suzuWalkBUrl from '../assets/images/suzu_walk_opposite_1796684356772.jpg';
import suzuNeutralTPoseUrl from '../assets/images/suzu_neutral_tpose_1796683083116.jpg';
import suzuSideUrl from '../assets/images/suzu_side_2d_1796684356701.jpg';
import suzuBackUrl from '../assets/images/suzu_back_2d_1796684357548.jpg';

interface IllustrationPreviewProps {
  onOpenHanamori: () => void;
}

type PoseId = 'walk_a' | 'walk_b' | 'tpose' | 'side' | 'back';

const POSE_ITEMS: Record<PoseId, { label: string; url: string; filename: string }> = {
  walk_a: {
    label: 'Caminar frontal',
    url: suzuWalkAUrl,
    filename: 'suzu_2d_caminar.jpg',
  },
  walk_b: {
    label: 'Paso alterno',
    url: suzuWalkBUrl,
    filename: 'suzu_2d_paso_alterno.jpg',
  },
  tpose: {
    label: 'Pose neutra (9 capas)',
    url: suzuNeutralTPoseUrl,
    filename: 'suzu_2d_pose_t.jpg',
  },
  side: {
    label: 'Perfil',
    url: suzuSideUrl,
    filename: 'suzu_2d_perfil.jpg',
  },
  back: {
    label: 'Espalda',
    url: suzuBackUrl,
    filename: 'suzu_2d_espalda.jpg',
  },
};

export const IllustrationPreview: React.FC<IllustrationPreviewProps> = ({ onOpenHanamori }) => {
  const [poseMode, setPoseMode] = useState<PoseId>('walk_a');
  const [zoomMode, setZoomMode] = useState<'fit' | 'detail'>('fit');

  const activePose = POSE_ITEMS[poseMode];

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = activePose.url;
    link.download = activePose.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section className="fixed inset-0 z-20 flex flex-col bg-white pt-16 pb-24">
      <div className="flex flex-1 items-center justify-center overflow-auto bg-white px-4 py-4">
        <div
          className={`flex items-center justify-center bg-white transition-all ${
            zoomMode === 'detail' ? 'max-w-2xl' : 'h-full max-h-[75dvh] max-w-xl'
          }`}
        >
          <img
            src={activePose.url}
            alt={`Modelo 2D oficial de Suzu — ${activePose.label}`}
            referrerPolicy="no-referrer"
            className={
              zoomMode === 'detail'
                ? 'h-auto w-full object-contain'
                : 'h-full max-h-[73dvh] w-auto object-contain'
            }
          />
        </div>
      </div>

      {/* Barra inferior compacta para alternar láminas 2D, encuadre, descarga o volver a Hanamori */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 z-30 flex w-[96vw] max-w-[920px] -translate-x-1/2 justify-center">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#e7d8df] bg-white/95 px-3 py-2 shadow-lg">
          <div className="flex flex-wrap items-center justify-center gap-1">
            {(Object.keys(POSE_ITEMS) as PoseId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setPoseMode(id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  poseMode === id
                    ? 'bg-[#2b2126] text-white'
                    : 'border border-[#e7d8df] bg-[#fdf9fb] text-[#4a3b42] hover:bg-[#f7e4ec]'
                }`}
              >
                {POSE_ITEMS[id].label}
              </button>
            ))}
          </div>

          <span aria-hidden="true" className="hidden text-[#c8b6bf] sm:inline">
            ·
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                zoomMode === 'fit'
                  ? 'bg-[#2b2126] text-white'
                  : 'border border-[#e7d8df] bg-[#fdf9fb] text-[#4a3b42] hover:bg-[#f7e4ec]'
              }`}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Cuerpo completo</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('detail')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                zoomMode === 'detail'
                  ? 'bg-[#2b2126] text-white'
                  : 'border border-[#e7d8df] bg-[#fdf9fb] text-[#4a3b42] hover:bg-[#f7e4ec]'
              }`}
            >
              <ZoomIn className="h-3.5 w-3.5" />
              <span>Ampliar detalles</span>
            </button>
          </div>

          <span aria-hidden="true" className="hidden text-[#c8b6bf] sm:inline">
            ·
          </span>

          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded-lg bg-[#d66b93] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#c35982] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Descargar</span>
          </button>

          <button
            type="button"
            onClick={onOpenHanamori}
            className="rounded-lg border border-[#e7d8df] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2b2126] transition-colors hover:bg-[#faf3f6] whitespace-nowrap"
          >
            Ver en Hanamori
          </button>
        </div>
      </div>
    </section>
  );
};
