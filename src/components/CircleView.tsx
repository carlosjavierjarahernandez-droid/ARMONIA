import { Volume2, ArrowRight } from 'lucide-react';
import {
  AccidentalDisplay,
  KeySignature,
  Mode,
  NotationSystem,
  buildDiatonicChord,
  buildScale,
  formatNoteName,
  getCircleKeys,
  getEnharmonicKeyCounterpart,
  getKeyLabel,
  getKeySignatureDescription,
  getRelativeModeInfo,
} from '../theory/musicEngine';
import { audioEngine } from '../theory/audioEngine';
import { MusicStaff } from './MusicStaff';

interface CircleViewProps {
  keySig: KeySignature;
  mode: Mode;
  notation: NotationSystem;
  accidentalDisplay: AccidentalDisplay;
  onSelectKey: (key: KeySignature, nextMode?: Mode) => void;
  onNavigateModule: (tab: 'escalas' | 'acordes' | 'cadencias') => void;
  onActiveNotesChange: (midiNotes: number[], color?: string) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeAnnulusSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, outerR, endDeg);
  const p2 = polarToCartesian(cx, cy, outerR, startDeg);
  const p3 = polarToCartesian(cx, cy, innerR, startDeg);
  const p4 = polarToCartesian(cx, cy, innerR, endDeg);
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 0 0 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 0 1 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

export function CircleView({
  keySig,
  mode,
  notation,
  accidentalDisplay,
  onSelectKey,
  onNavigateModule,
  onActiveNotesChange,
}: CircleViewProps) {
  const circleKeys = getCircleKeys(accidentalDisplay);
  const selectedIndex = Math.max(
    0,
    circleKeys.findIndex((k) => k.majorRoot.pitchClass === keySig.majorRoot.pitchClass)
  );
  const subIndex = (selectedIndex - 1 + 12) % 12; // IV (left neighbor)
  const domIndex = (selectedIndex + 1) % 12;      // V (right neighbor)
  const enharmonicCounterpart = getEnharmonicKeyCounterpart(keySig);

  const scaleType = mode === 'major' ? 'major' : 'natural_minor';
  const tonicChord = buildDiatonicChord(keySig, scaleType, 1, false, 0, 4);
  const subChord = buildDiatonicChord(keySig, scaleType, 4, false, 0, 4);
  const domChord = buildDiatonicChord(
    keySig,
    mode === 'major' ? 'major' : 'harmonic_minor',
    5,
    true,
    0,
    4
  );

  const relative = getRelativeModeInfo(keySig, mode, notation);
  const tonicScale = buildScale(keySig, scaleType, 4).slice(0, 7);

  const playChordAndFlash = (notes: number[], color: string) => {
    onActiveNotesChange(notes, color);
    audioEngine.playChord(notes, { durationSec: 1.5, velocity: 0.48 });
    window.setTimeout(() => onActiveNotesChange([], undefined), 950);
  };

  const handleSelectSector = (target: KeySignature, nextMode: Mode) => {
    onSelectKey(target, nextMode);
    const chord = buildDiatonicChord(target, nextMode === 'major' ? 'major' : 'natural_minor', 1, false, 0, 4);
    playChordAndFlash(chord.voicedMidi, '#1E4D7B');
  };

  const cx = 230;
  const cy = 230;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Interactive Stage: Circle of Fifths SVG */}
      <section className="lg:col-span-7 bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-8 flex flex-col items-center">
        <div className="w-full flex flex-wrap items-baseline justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#14181F] tracking-tight">
              Círculo de quintas
            </h2>
            <p className="text-sm text-[#525A66] mt-0.5">
              Selecciona cualquier tonalidad mayor o relativa menor para explorar sus vecinas funcionales.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#525A66]">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[#1E4D7B]" aria-hidden="true" />
              I Tónica
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[#266957]" aria-hidden="true" />
              IV Subdom.
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[#9F2A35]" aria-hidden="true" />
              V Dom.
            </span>
          </div>
        </div>

        <div className="w-full max-w-[460px] mx-auto">
          <svg
            viewBox="0 0 460 460"
            className="w-full h-auto select-none"
            role="group"
            aria-label="Círculo interactivo de quintas"
          >
            {/* Outer guide ring with accidental counts */}
            <circle cx={cx} cy={cy} r={218} fill="none" stroke="#EAEDF2" strokeWidth="1" />

            {circleKeys.map((ks, idx) => {
              const startAngle = idx * 30 - 15;
              const endAngle = idx * 30 + 15;
              const midAngle = idx * 30;

              const isSelectedKey = idx === selectedIndex;
              const isSub = idx === subIndex;
              const isDom = idx === domIndex;

              const isMajorActive = isSelectedKey && mode === 'major';
              const isMinorActive = isSelectedKey && mode === 'minor';

              const outerFill = isMajorActive
                ? '#1E4D7B'
                : isSub && mode === 'major'
                  ? '#E7F2EE'
                  : isDom && mode === 'major'
                    ? '#F9EBEB'
                    : isSelectedKey
                      ? '#E9F0F7'
                      : '#FFFFFF';

              const innerFill = isMinorActive
                ? '#1E4D7B'
                : isSub && mode === 'minor'
                  ? '#E7F2EE'
                  : isDom && mode === 'minor'
                    ? '#F9EBEB'
                    : isSelectedKey
                      ? '#E9F0F7'
                      : '#F7F8FA';

              const outerTextFill = isMajorActive
                ? '#FFFFFF'
                : isSub && mode === 'major'
                  ? '#266957'
                  : isDom && mode === 'major'
                    ? '#9F2A35'
                    : '#14181F';

              const innerTextFill = isMinorActive
                ? '#FFFFFF'
                : isSub && mode === 'minor'
                  ? '#266957'
                  : isDom && mode === 'minor'
                    ? '#9F2A35'
                    : '#464F5B';

              const majorPos = polarToCartesian(cx, cy, 174, midAngle);
              const minorPos = polarToCartesian(cx, cy, 118, midAngle);
              const accPos = polarToCartesian(cx, cy, 212, midAngle);

              const accCount = ks.accidentalsCount;
              const sectorPair = getEnharmonicKeyCounterpart(ks);
              const showDual = accidentalDisplay === 'both' && sectorPair !== null;
              const accText = showDual
                ? `${accCount > 0 ? `${accCount}♯` : `${Math.abs(accCount)}♭`}/${sectorPair.accidentalsCount > 0 ? `${sectorPair.accidentalsCount}♯` : `${Math.abs(sectorPair.accidentalsCount)}♭`}`
                : accCount === 0
                  ? '0'
                  : accCount > 0
                    ? `${accCount}♯`
                    : `${Math.abs(accCount)}♭`;

              return (
                <g key={ks.id}>
                  {/* Outer Major Sector */}
                  <path
                    d={describeAnnulusSector(cx, cy, 144, 200, startAngle, endAngle)}
                    fill={outerFill}
                    stroke="#D6DCE5"
                    strokeWidth="1"
                    className="cursor-pointer transition-colors duration-150 hover:opacity-90"
                    onClick={() => handleSelectSector(ks, 'major')}
                  />
                  {showDual ? (
                    <text
                      x={majorPos.x}
                      y={majorPos.y - 2}
                      textAnchor="middle"
                      fontFamily="'Plus Jakarta Sans', sans-serif"
                      fontSize={notation === 'latin' ? '10.5' : '11.5'}
                      fontWeight={isMajorActive || isSub || isDom ? '600' : '500'}
                      fill={outerTextFill}
                      className="pointer-events-none"
                    >
                      <tspan x={majorPos.x} dy="0">
                        {formatNoteName(ks.majorRoot, notation)}
                      </tspan>
                      <tspan x={majorPos.x} dy="12">
                        {formatNoteName(sectorPair.majorRoot, notation)}
                      </tspan>
                    </text>
                  ) : (
                    <text
                      x={majorPos.x}
                      y={majorPos.y + 5}
                      textAnchor="middle"
                      fontFamily="'Plus Jakarta Sans', sans-serif"
                      fontSize={notation === 'latin' ? '14' : '16'}
                      fontWeight={isMajorActive || isSub || isDom ? '600' : '500'}
                      fill={outerTextFill}
                      className="pointer-events-none"
                    >
                      {formatNoteName(ks.majorRoot, notation)}
                    </text>
                  )}

                  {/* Inner Relative Minor Sector */}
                  <path
                    d={describeAnnulusSector(cx, cy, 94, 144, startAngle, endAngle)}
                    fill={innerFill}
                    stroke="#D6DCE5"
                    strokeWidth="1"
                    className="cursor-pointer transition-colors duration-150 hover:opacity-90"
                    onClick={() => handleSelectSector(ks, 'minor')}
                  />
                  {showDual ? (
                    <text
                      x={minorPos.x}
                      y={minorPos.y - 2}
                      textAnchor="middle"
                      fontFamily="'Plus Jakarta Sans', sans-serif"
                      fontSize={notation === 'latin' ? '9' : '10'}
                      fontWeight={isMinorActive ? '600' : '500'}
                      fill={innerTextFill}
                      className="pointer-events-none"
                    >
                      <tspan x={minorPos.x} dy="0">
                        {formatNoteName(ks.minorRoot, notation)}m
                      </tspan>
                      <tspan x={minorPos.x} dy="10.5">
                        {formatNoteName(sectorPair.minorRoot, notation)}m
                      </tspan>
                    </text>
                  ) : (
                    <text
                      x={minorPos.x}
                      y={minorPos.y + 4}
                      textAnchor="middle"
                      fontFamily="'Plus Jakarta Sans', sans-serif"
                      fontSize={notation === 'latin' ? '11.5' : '12.5'}
                      fontWeight={isMinorActive ? '600' : '500'}
                      fill={innerTextFill}
                      className="pointer-events-none"
                    >
                      {formatNoteName(ks.minorRoot, notation)}m
                    </text>
                  )}

                  {/* Outer Accidental Count */}
                  <text
                    x={accPos.x}
                    y={accPos.y + 4}
                    textAnchor="middle"
                    fontFamily="'IBM Plex Mono', monospace"
                    fontSize={showDual ? '8.5' : '10.5'}
                    fill={isSelectedKey ? '#1E4D7B' : '#6E7784'}
                    fontWeight={isSelectedKey ? '600' : '400'}
                    className="pointer-events-none"
                  >
                    {accText}
                  </text>
                </g>
              );
            })}

            {/* Center Display Hub */}
            <circle cx={cx} cy={cy} r={84} fill="#FFFFFF" stroke="#DFE3EA" strokeWidth="1" />
            <text
              x={cx}
              y={cy - 12}
              textAnchor="middle"
              fontFamily="'Fraunces', Georgia, serif"
              fontSize="26"
              fontWeight="500"
              fill="#14181F"
            >
              {formatNoteName(mode === 'major' ? keySig.majorRoot : keySig.minorRoot, notation)}
            </text>
            <text
              x={cx}
              y={cy + 10}
              textAnchor="middle"
              fontFamily="'Plus Jakarta Sans', sans-serif"
              fontSize="12.5"
              fill="#525A66"
            >
              {mode === 'major' ? 'Mayor' : 'Menor'}
            </text>
            <text
              x={cx}
              y={cy + 32}
              textAnchor="middle"
              fontFamily="'IBM Plex Mono', monospace"
              fontSize="11"
              fill="#6E7784"
            >
              {keySig.accidentalsCount === 0
                ? 'Sin alteraciones'
                : keySig.accidentalsCount > 0
                  ? `${keySig.accidentalsCount} sostenido${keySig.accidentalsCount > 1 ? 's' : ''}`
                  : `${Math.abs(keySig.accidentalsCount)} bemol${Math.abs(keySig.accidentalsCount) > 1 ? 'es' : ''}`}
            </text>
          </svg>
        </div>
      </section>

      {/* Concept & Inspection Deck */}
      <aside className="lg:col-span-5 flex flex-col gap-6">
        <div className="bg-white border border-[#DFE3EA] rounded-xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-[#6E7784] mb-1">
                Tonalidad activa · Armadura
              </p>
              <h3 className="font-display text-3xl font-medium text-[#14181F] tracking-tight">
                {getKeyLabel(keySig, mode, notation)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => playChordAndFlash(tonicChord.voicedMidi, '#1E4D7B')}
              className="px-3.5 py-2 text-xs font-medium text-[#1E4D7B] bg-[#E9F0F7] hover:bg-[#DAE5F1] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-ring"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Oír tónica
            </button>
          </div>

          <p className="mt-3 text-sm text-[#525A66] leading-relaxed">
            {getKeySignatureDescription(keySig, notation)}.{' '}
            Relativa {mode === 'major' ? 'menor' : 'mayor'}:{' '}
            <button
              type="button"
              onClick={() => handleSelectSector(keySig, relative.targetMode)}
              className="text-[#1E4D7B] font-medium underline underline-offset-4 hover:text-[#15395C] cursor-pointer"
            >
              {relative.label}
            </button>
            .
            {enharmonicCounterpart && (
              <span className="block mt-1.5 text-xs text-[#6E7784]">
                Equivalencia enarmónica:{' '}
                <button
                  type="button"
                  onClick={() => handleSelectSector(enharmonicCounterpart, mode)}
                  className="text-[#1E4D7B] font-medium underline underline-offset-4 hover:text-[#15395C] cursor-pointer"
                >
                  Cambiar a {getKeyLabel(enharmonicCounterpart, mode, notation)}
                </button>
              </span>
            )}
          </p>

          <div className="mt-5 pt-5 border-t border-[#EAEDF2]">
            <MusicStaff
              keySignature={keySig}
              notes={tonicScale.map((d) => d.note)}
              mode="melodic"
              notation={notation}
              compact
              showLabels={false}
              caption={`Armadura de ${getKeyLabel(keySig, mode, notation)}`}
              onNoteClick={(note) => {
                onActiveNotesChange([note.midi], '#1E4D7B');
                audioEngine.playNote(note.midi, 1.0, 0.55);
                window.setTimeout(() => onActiveNotesChange([], undefined), 600);
              }}
            />
          </div>
        </div>

        {/* Functional Neighborhood (IV - I - V7) */}
        <div className="bg-white border border-[#DFE3EA] rounded-xl p-6">
          <h4 className="text-sm font-semibold text-[#14181F] mb-1">
            Vecinas funcionales principales
          </h4>
          <p className="text-xs text-[#6E7784] mb-4">
            Pulsa cada grado para escuchar su color y su papel respecto a la tónica.
          </p>

          <div className="divide-y divide-[#EAEDF2]">
            {[
              { chord: subChord, role: 'Subdominante', color: '#266957', neighborKey: circleKeys[subIndex] },
              { chord: tonicChord, role: 'Tónica', color: '#1E4D7B', neighborKey: keySig },
              { chord: domChord, role: 'Dominante', color: '#9F2A35', neighborKey: circleKeys[domIndex] },
            ].map(({ chord, role, color, neighborKey }) => (
              <button
                key={chord.degree}
                type="button"
                onClick={() => playChordAndFlash(chord.voicedMidi, color)}
                className="w-full py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4 text-left hover:bg-[#F7F8FA] -mx-2 px-2 rounded-lg transition-colors cursor-pointer focus-ring"
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span
                    className="font-mono-num text-sm font-semibold w-10 shrink-0"
                    style={{ color }}
                  >
                    {chord.roman}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#14181F] truncate">
                      {notation === 'latin' ? chord.symbolLatin : chord.symbolAnglo}
                    </div>
                    <div className="text-xs text-[#6E7784]">
                      {role} · {chord.notes.map((n) => formatNoteName(n, notation)).join(' – ')}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-[#6E7784] whitespace-nowrap shrink-0">
                  {getKeyLabel(neighborKey, mode, notation)}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-[#EAEDF2] flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigateModule('escalas')}
              className="text-xs font-medium text-[#1E4D7B] hover:text-[#15395C] inline-flex items-center gap-1 cursor-pointer"
            >
              Ver escala completa <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <span className="text-[#C6CDD7]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigateModule('acordes')}
              className="text-xs font-medium text-[#1E4D7B] hover:text-[#15395C] inline-flex items-center gap-1 cursor-pointer"
            >
              Acordes diatónicos <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <span className="text-[#C6CDD7]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigateModule('cadencias')}
              className="text-xs font-medium text-[#1E4D7B] hover:text-[#15395C] inline-flex items-center gap-1 cursor-pointer"
            >
              Cadencias <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
