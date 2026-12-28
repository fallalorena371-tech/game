import React, { useState } from 'react';
import { Building2, Compass, Layers, MapPin, Train, Trees, AlertCircle } from 'lucide-react';

interface ProposedZone {
  id: string;
  number: string;
  name: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  area: number;
  share: string;
  fill: string;
  stroke: string;
  badgeColor: string;
  verticalNotes: string;
  elements: string[];
  connections: string;
  buildings: Array<{
    label: string;
    floors: string;
    x: number;
    z: number;
    w: number;
    d: number;
  }>;
}

const PROPOSED_ZONES: ProposedZone[] = [
  {
    id: 'rail',
    number: '4',
    name: 'Distrito ferroviario',
    x: 0,
    z: 0,
    width: 25,
    depth: 32,
    area: 800,
    share: '11.2%',
    fill: '#e3ecf7',
    stroke: '#5b7fa6',
    badgeColor: '#36587d',
    verticalNotes: 'Estación de acceso en planta + paso elevado/andén cubierto',
    elements: [
      'Estación de tren Hanamori (14 × 10 m)',
      'Andén cubierto y torniquetes (22 × 5 m)',
      'Plazoleta de espera con bancas y bicicletero',
      'Vías férreas que continúan visualmente al horizonte oeste',
    ],
    connections: 'Conecta directamente al Este con la Zona escolar y al Sur con el Centro comercial.',
    buildings: [
      { label: 'Estación', floors: '1–2 pisos', x: 4, z: 10, w: 14, d: 10 },
      { label: 'Andén', floors: 'Cubierto', x: 1.5, z: 2.5, w: 22, d: 5 },
    ],
  },
  {
    id: 'school',
    number: '3',
    name: 'Zona escolar',
    x: 25,
    z: 0,
    width: 50,
    depth: 32,
    area: 1600,
    share: '22.4%',
    fill: '#fce8ef',
    stroke: '#c97896',
    badgeColor: '#994767',
    verticalNotes: 'Edificio escolar japonés de 2–3 pisos + azotea interior',
    elements: [
      'Edificio principal (36 × 14 m) con aulas, pasillos, casilleros y escaleras',
      'Patio frontal de acceso con camino y cerezos (inspiración arquitectónica)',
      'Área lateral de descanso y espacio para actividades extracurriculares',
      'Paleta confirmada: piso amarillo plátano pálido, paredes rosa pastel y escritorios marrón natural',
    ],
    connections: 'Acceso principal al Paseo Central, junto al Distrito ferroviario y la Zona natural.',
    buildings: [
      { label: 'Edificio Escolar', floors: '2–3 pisos', x: 32, z: 3.5, w: 36, d: 13 },
      { label: 'Patio / Cerezos', floors: 'Exterior', x: 38, z: 18, w: 24, d: 11 },
    ],
  },
  {
    id: 'nature',
    number: '5',
    name: 'Zona natural y parques',
    x: 75,
    z: 0,
    width: 30,
    depth: 32,
    area: 960,
    share: '13.4%',
    fill: '#e3f3e6',
    stroke: '#5c946b',
    badgeColor: '#376b45',
    verticalNotes: 'Espacio abierto arbolado de transición natural hacia las colinas exteriores',
    elements: [
      'Parque Hanamori con senderos peatonales',
      'Árboles de cerezo, flores y áreas verdes',
      'Bancas, glorietas y pequeño estanque de descanso',
    ],
    connections: 'Borde norte-este entre la Zona escolar y el Distrito residencial.',
    buildings: [
      { label: 'Estanque / Jardín', floors: 'Parque', x: 81, z: 6, w: 16, d: 10 },
      { label: 'Paseo Arbolado', floors: 'Bancas', x: 78, z: 19, w: 22, d: 9 },
    ],
  },
  {
    id: 'promenade',
    number: '—',
    name: 'Paseo Peatonal Central',
    x: 0,
    z: 32,
    width: 105,
    depth: 4,
    area: 420,
    share: '5.9%',
    fill: '#f5efe6',
    stroke: '#a89279',
    badgeColor: '#6d5843',
    verticalNotes: 'Corredor principal Este–Oeste que articula toda la ciudad',
    elements: [
      'Avenida peatonal continua de 105 × 4 m',
      'Cruces seguros frente a cada distrito, farolas y bancas',
    ],
    connections: 'Une las 3 zonas del norte con las 3 zonas del sur sin rodeos.',
    buildings: [],
  },
  {
    id: 'commercial',
    number: '1',
    name: 'Centro comercial',
    x: 0,
    z: 36,
    width: 35,
    depth: 32,
    area: 1120,
    share: '15.7%',
    fill: '#fff0dd',
    stroke: '#cc8b45',
    badgeColor: '#965c1e',
    verticalNotes: 'Centro comercial de 2 pisos interiores para tiendas de ropa y accesorios',
    elements: [
      'Centro comercial compacto (18 × 14 m, 2 plantas interiores)',
      'Supermercado / tienda de alimentos (10 × 10 m)',
      'Tiendas de ropa, accesorios y galería peatonal',
    ],
    connections: 'Frente a la Estación ferroviaria y junto al Distrito de entretenimiento.',
    buildings: [
      { label: 'Centro Comercial', floors: '2 pisos', x: 3, z: 40, w: 18, d: 14 },
      { label: 'Supermercado', floors: '1 piso', x: 23, z: 42, w: 10, d: 10 },
      { label: 'Locales', floors: '1 piso', x: 5, z: 57, w: 22, d: 7 },
    ],
  },
  {
    id: 'entertainment',
    number: '6',
    name: 'Distrito de entretenimiento',
    x: 35,
    z: 36,
    width: 32,
    depth: 32,
    area: 1024,
    share: '14.3%',
    fill: '#f0e7fb',
    stroke: '#8a6ab8',
    badgeColor: '#5e428a',
    verticalNotes: 'Edificios de 1–2 pisos (cine con sala interior y cafetería con terraza)',
    elements: [
      'Cine Hanamori (14 × 12 m) con vestíbulo y sala interior',
      'Cafetería con terraza exterior (10 × 9 m)',
      'Restaurante familiar (10 × 10 m) y plaza recreativa',
    ],
    connections: 'En el centro sur, cruzando directamente desde la Zona escolar.',
    buildings: [
      { label: 'Cafetería', floors: '1–2 pisos', x: 38, z: 39, w: 10, d: 9 },
      { label: 'Restaurante', floors: '1 piso', x: 52, z: 39, w: 11, d: 10 },
      { label: 'Cine', floors: '2 pisos', x: 42, z: 52, w: 16, d: 12 },
    ],
  },
  {
    id: 'residential',
    number: '2',
    name: 'Distrito residencial',
    x: 67,
    z: 36,
    width: 38,
    depth: 32,
    area: 1216,
    share: '17.0%',
    fill: '#fdeae2',
    stroke: '#c9785d',
    badgeColor: '#914830',
    verticalNotes: 'Edificio de departamentos (3 pisos) y viviendas de 1–2 pisos visitables y personalizables',
    elements: [
      'Edificio de departamentos (12 × 10 m, 3 pisos interiores)',
      'Casa japonesa tradicional (10 × 9 m)',
      'Casa japonesa moderna (9 × 9 m) y casa familiar (10 × 9 m)',
      'Calle residencial tranquila y espacio común',
    ],
    connections: 'Colinda al norte con la Zona natural y al oeste con Entretenimiento.',
    buildings: [
      { label: 'Departamentos', floors: '3 pisos', x: 70, z: 39, w: 12, d: 10 },
      { label: 'Casa Moderna', floors: '2 pisos', x: 88, z: 39, w: 11, d: 9 },
      { label: 'Casa Tradicional', floors: '1–2 pisos', x: 70, z: 54, w: 12, d: 10 },
      { label: 'Casa Familiar', floors: '2 pisos', x: 88, z: 54, w: 11, d: 10 },
    ],
  },
];

interface HanamoriMapPreviewProps {
  onSwitchToStage1: () => void;
}

export const HanamoriMapPreview: React.FC<HanamoriMapPreviewProps> = ({
  onSwitchToStage1,
}) => {
  const [selectedId, setSelectedId] = useState<string>('school');
  const selectedZone =
    PROPOSED_ZONES.find((z) => z.id === selectedId) ?? PROPOSED_ZONES[1];

  return (
    <section
      aria-label="Vista previa del plano propuesto de Hanamori"
      className="fixed inset-0 z-20 overflow-y-auto bg-[#f6eff2] pt-20 pb-8 px-4 sm:px-6"
    >
      <div className="mx-auto max-w-7xl space-y-4">
        {/* Encabezado de propuesta */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#e7d8df] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8a576d]">
              <span>Etapa 2 · Distribución aprobada</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Terreno jugable: 105 × 68 m (7,140 m²)</span>
            </div>
            <h2 className="font-display mt-1 text-lg font-bold text-[#2b2126] sm:text-xl">
              Plano oficial de Hanamori (6 zonas + paisaje exterior decorativo)
            </h2>
          </div>

          <button
            type="button"
            onClick={onSwitchToStage1}
            className="shrink-0 rounded-xl bg-[#2b2126] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3f3238] whitespace-nowrap"
          >
            Explorar Hanamori en 3D
          </button>
        </div>

        {/* Cuerpo principal: Plano SVG interactivo + panel de detalle */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {/* Plano arquitectónico interactivo */}
          <div className="rounded-2xl border border-[#e7d8df] bg-white p-3 shadow-sm sm:p-4 lg:col-span-8">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6f5d66]">
              <span>Haz clic en cualquier zona para inspeccionar sus medidas y edificios</span>
              <span className="flex items-center gap-1 font-medium text-[#2b2126]">
                <Compass className="h-3.5 w-3.5 text-[#b56384]" />
                Norte arriba · Escala en metros
              </span>
            </div>

            <div className="w-full overflow-hidden rounded-xl border border-[#e7d8df] bg-[#e6efe1]">
              <svg
                viewBox="-24 -22 153 112"
                className="h-auto w-full select-none"
                role="img"
                aria-label="Plano de distribución de Hanamori de 105 por 68 metros con paisaje exterior decorativo"
              >
                <defs>
                  <radialGradient id="horizonFog" cx="50%" cy="50%" r="65%">
                    <stop offset="58%" stopColor="#ddebd7" stopOpacity="0" />
                    <stop offset="100%" stopColor="#d9e8f5" stopOpacity="0.92" />
                  </radialGradient>
                </defs>

                {/* Fondo paisaje exterior decorativo */}
                <rect x="-24" y="-22" width="153" height="112" fill="#d9e8d3" />

                {/* Colinas lejanas decorativas fuera del límite jugable */}
                <path
                  d="M -24 -12 Q -5 -22 18 -13 T 64 -15 T 110 -12 L 129 -10 L 129 -22 L -24 -22 Z"
                  fill="#b7cfb5"
                  opacity="0.85"
                />
                <path
                  d="M 109 -22 Q 124 12 117 44 T 122 90 L 129 90 L 129 -22 Z"
                  fill="#bfd4ba"
                  opacity="0.7"
                />
                <path
                  d="M -24 72 Q 10 86 52 78 T 129 80 L 129 90 L -24 90 Z"
                  fill="#c2d6bd"
                  opacity="0.75"
                />

                {/* Vías del tren continuando visualmente al horizonte */}
                <g opacity="0.85">
                  <line x1="-24" y1="3.8" x2="26" y2="3.8" stroke="#6c757d" strokeWidth="1.2" />
                  <line x1="-24" y1="5.4" x2="26" y2="5.4" stroke="#6c757d" strokeWidth="1.2" />
                  <line
                    x1="-24"
                    y1="4.6"
                    x2="26"
                    y2="4.6"
                    stroke="#8b6f5c"
                    strokeWidth="2.4"
                    strokeDasharray="0.9 1.3"
                  />
                  <text
                    x="-21"
                    y="1.8"
                    fontSize="2.7"
                    fill="#495057"
                    fontWeight="600"
                  >
                    Vías al horizonte (decorativo)
                  </text>
                </g>

                {/* Árboles exteriores decorativos */}
                {[
                  [-14, -7],
                  [-8, 22],
                  [-12, 48],
                  [-10, 68],
                  [18, -9],
                  [45, -10],
                  [72, -8],
                  [95, -9],
                  [114, 12],
                  [116, 36],
                  [114, 62],
                  [25, 76],
                  [62, 77],
                  [96, 75],
                ].map(([tx, tz], idx) => (
                  <g key={idx} transform={`translate(${tx}, ${tz})`}>
                    <circle cx="0" cy="0" r="2.7" fill="#8bb782" opacity="0.88" />
                    <circle cx="0.6" cy="-0.5" r="1.7" fill="#a2cb98" opacity="0.85" />
                  </g>
                ))}

                {/* Niebla suave de horizonte */}
                <rect x="-24" y="-22" width="153" height="112" fill="url(#horizonFog)" pointerEvents="none" />

                {/* Etiquetas de paisaje exterior */}
                <text x="52.5" y="-15" textAnchor="middle" fontSize="2.9" fill="#4f6b53" fontWeight="600">
                  Colinas lejanas, árboles exteriores y niebla suave (decorativo, no jugable)
                </text>

                {/* Zonas dentro del rectángulo exacto 105 x 68 m */}
                {PROPOSED_ZONES.map((zone) => {
                  const isSelected = zone.id === selectedZone.id;
                  return (
                    <g
                      key={zone.id}
                      onClick={() => setSelectedId(zone.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={zone.x}
                        y={zone.z}
                        width={zone.width}
                        height={zone.depth}
                        fill={zone.fill}
                        stroke={isSelected ? '#2b2126' : zone.stroke}
                        strokeWidth={isSelected ? 0.9 : 0.45}
                      />

                      {/* Huellas de edificios previstos */}
                      {zone.buildings.map((b, bIdx) => (
                        <g key={bIdx}>
                          <rect
                            x={b.x}
                            y={b.z}
                            width={b.w}
                            height={b.d}
                            rx="0.8"
                            fill="#ffffff"
                            fillOpacity="0.82"
                            stroke={zone.stroke}
                            strokeWidth="0.35"
                          />
                          <text
                            x={b.x + b.w / 2}
                            y={b.z + b.d / 2 - 0.6}
                            textAnchor="middle"
                            fontSize="2.3"
                            fontWeight="700"
                            fill="#2b2126"
                          >
                            {b.label}
                          </text>
                          <text
                            x={b.x + b.w / 2}
                            y={b.z + b.d / 2 + 2.1}
                            textAnchor="middle"
                            fontSize="1.8"
                            fill="#6f5d66"
                          >
                            {b.floors}
                          </text>
                        </g>
                      ))}

                      {/* Título y medida de la zona */}
                      {zone.id === 'promenade' ? (
                        <text
                          x={52.5}
                          y={34.7}
                          textAnchor="middle"
                          fontSize="2.2"
                          fontWeight="700"
                          fill="#574534"
                        >
                          Paseo Peatonal Central · 105 × 4 m (420 m²)
                        </text>
                      ) : (
                        <>
                          <text
                            x={zone.x + 1.8}
                            y={zone.z + zone.depth - 3.6}
                            fontSize="2.7"
                            fontWeight="700"
                            fill={zone.badgeColor}
                          >
                            {zone.number}. {zone.name}
                          </text>
                          <text
                            x={zone.x + 1.8}
                            y={zone.z + zone.depth - 1.2}
                            fontSize="2.1"
                            fill="#4a3b42"
                          >
                            {zone.width} × {zone.depth} m · {zone.area} m²
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Contorno límite jugable exacto 105 × 68 m */}
                <rect
                  x="0"
                  y="0"
                  width="105"
                  height="68"
                  fill="none"
                  stroke="#2b2126"
                  strokeWidth="0.8"
                  strokeDasharray="2 1"
                  pointerEvents="none"
                />

                {/* Cotas métricas exteriores */}
                <g fill="#2b2126" fontSize="2.6" fontWeight="700">
                  <line x1="0" y1="71.5" x2="105" y2="71.5" stroke="#2b2126" strokeWidth="0.45" />
                  <text x="52.5" y="75" textAnchor="middle">
                    Largo total jugable: 105 m (Oeste → Este)
                  </text>

                  <line x1="-4" y1="0" x2="-4" y2="68" stroke="#2b2126" strokeWidth="0.45" />
                  <text
                    x="-7"
                    y="34"
                    textAnchor="middle"
                    transform="rotate(-90, -7, 34)"
                  >
                    Ancho total: 68 m
                  </text>
                </g>
              </svg>
            </div>
          </div>

          {/* Panel lateral de detalle de zona y estado de Suzu */}
          <div className="space-y-4 lg:col-span-4">
            {/* Selector rápido de zonas */}
            <div className="rounded-2xl border border-[#e7d8df] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#2b2126]">
                  Detalle de zona seleccionada
                </h3>
                <span className="text-xs font-semibold tabular-nums text-[#8a576d]">
                  {selectedZone.area} m² ({selectedZone.share})
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {PROPOSED_ZONES.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedId(z.id)}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                      z.id === selectedZone.id
                        ? 'border-[#2b2126] bg-[#2b2126] text-white'
                        : 'border-[#e7d8df] bg-[#faf5f7] text-[#4a3b42] hover:bg-[#f2e8ed]'
                    }`}
                  >
                    {z.number === '—' ? 'Paseo' : `${z.number}. ${z.name.split(' ')[0]}`}
                  </button>
                ))}
              </div>

              <div className="mt-3 space-y-2.5 border-t border-[#efe4e9] pt-3 text-xs text-[#4a3b42]">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b56384]" />
                  <div>
                    <p className="font-semibold text-[#2b2126]">{selectedZone.name}</p>
                    <p className="tabular-nums text-[#6f5d66]">
                      Dimensiones: {selectedZone.width} m × {selectedZone.depth} m · Superficie:{' '}
                      {selectedZone.area} m²
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b56384]" />
                  <p>{selectedZone.verticalNotes}</p>
                </div>

                <div className="flex items-start gap-2">
                  <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b56384]" />
                  <ul className="list-disc space-y-1 pl-4">
                    {selectedZone.elements.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <p className="rounded-xl bg-[#faf5f7] p-2.5 text-[11px] text-[#5c4c54]">
                  <strong>Conexiones:</strong> {selectedZone.connections}
                </p>
              </div>
            </div>

            {/* Estado del modelo de Suzu */}
            <div className="rounded-2xl border border-[#f0d8e2] bg-white p-4 shadow-sm">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#b56384]" />
                <div className="text-xs leading-relaxed text-[#4a3b42]">
                  <h3 className="font-display text-sm font-bold text-[#2b2126]">
                    Suzu (2D animada estilo Live2D)
                  </h3>
                  <p className="mt-1.5">
                    El modelo activo de <strong>Suzu</strong> es 100% 2D por capas estilo{' '}
                    <strong>Live2D</strong> con 9 partes articuladas (cabello trasero y delantero,
                    cabeza con parpadeo, torso, brazos, falda, piernas y pies) y vistas de{' '}
                    <strong>360°</strong> (frente, perfil y espalda) integradas en Hanamori.
                  </p>
                </div>
              </div>
            </div>

            {/* Resumen de entorno exterior */}
            <div className="rounded-2xl border border-[#e7d8df] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#2b2126]">
                <Trees className="h-4 w-4 text-[#5c946b]" />
                <Train className="h-4 w-4 text-[#5b7fa6]" />
                <span>Paisaje exterior decorativo incluido en el plano</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5c4c54]">
                Colinas lejanas, árboles perimetrales, vías del tren proyectadas hacia el horizonte
                oeste y niebla suave rodean los 105 × 68 m sin ampliar el área jugable.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
