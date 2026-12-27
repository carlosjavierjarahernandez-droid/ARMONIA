import { useState } from 'react';
import { Volume2, ArrowLeftRight } from 'lucide-react';
import {
  AccidentalDisplay,
  NotationSystem,
  formatNoteName,
  getChromaticPair,
  getEnharmonicCounterpart,
} from '../theory/musicEngine';
import {
  COMPOUND_INTERVALS,
  IntervalConsonance,
  SIMPLE_INTERVALS,
  buildStudyIntervalPair,
} from '../theory/intervalsData';
import { audioEngine } from '../theory/audioEngine';
import { MusicStaff, StaffClef } from './MusicStaff';

interface IntervalsViewProps {
  notation: NotationSystem;
  accidentalDisplay: AccidentalDisplay;
  onActiveNotesChange: (midiNotes: number[], color?: string) => void;
}

const CONSONANCE_STYLE: Record<IntervalConsonance, { text: string; bg: string; border: string }> = {
  perfect: { text: '#1E4D7B', bg: '#E9F0F7', border: '#1E4D7B' },
  imperfect: { text: '#266957', bg: '#E7F2EE', border: '#266957' },
  dissonance: { text: '#9F2A35', bg: '#F9EBEB', border: '#9F2A35' },
};

const ROOT_OPTIONS: { pc: number; sharp: { letterIndex: number; accidental: number }; flat: { letterIndex: number; accidental: number } }[] = [
  { pc: 0,  sharp: { letterIndex: 0, accidental: 0 },  flat: { letterIndex: 0, accidental: 0 } },
  { pc: 1,  sharp: { letterIndex: 0, accidental: 1 },  flat: { letterIndex: 1, accidental: -1 } },
  { pc: 2,  sharp: { letterIndex: 1, accidental: 0 },  flat: { letterIndex: 1, accidental: 0 } },
  { pc: 3,  sharp: { letterIndex: 1, accidental: 1 },  flat: { letterIndex: 2, accidental: -1 } },
  { pc: 4,  sharp: { letterIndex: 2, accidental: 0 },  flat: { letterIndex: 2, accidental: 0 } },
  { pc: 5,  sharp: { letterIndex: 3, accidental: 0 },  flat: { letterIndex: 3, accidental: 0 } },
  { pc: 6,  sharp: { letterIndex: 3, accidental: 1 },  flat: { letterIndex: 4, accidental: -1 } },
  { pc: 7,  sharp: { letterIndex: 4, accidental: 0 },  flat: { letterIndex: 4, accidental: 0 } },
  { pc: 8,  sharp: { letterIndex: 4, accidental: 1 },  flat: { letterIndex: 5, accidental: -1 } },
  { pc: 9,  sharp: { letterIndex: 5, accidental: 0 },  flat: { letterIndex: 5, accidental: 0 } },
  { pc: 10, sharp: { letterIndex: 5, accidental: 1 },  flat: { letterIndex: 6, accidental: -1 } },
  { pc: 11, sharp: { letterIndex: 6, accidental: 0 },  flat: { letterIndex: 6, accidental: 0 } },
];

export function IntervalsView({
  notation,
  accidentalDisplay,
  onActiveNotesChange,
}: IntervalsViewProps) {
  const [rootPC, setRootPC] = useState<number>(0); // Do / C
  const [scope, setScope] = useState<'simple' | 'compound'>('simple');
  const [selectedId, setSelectedId] = useState<string>('M3');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');
  const [playMode, setPlayMode] = useState<'melodic' | 'harmonic'>('melodic');
  const [clef, setClef] = useState<StaffClef>('treble');

  const rootEntry = ROOT_OPTIONS.find((r) => r.pc === rootPC) ?? ROOT_OPTIONS[0];
  const useFlats = accidentalDisplay === 'flats';
  const rootSpell = useFlats ? rootEntry.flat : rootEntry.sharp;
  const startOctave = direction === 'desc' ? 5 : 4;
  const rootWithOct = { ...rootSpell, octave: startOctave };

  const intervalList = scope === 'simple' ? SIMPLE_INTERVALS : COMPOUND_INTERVALS;
  const activeInterval = intervalList.find((i) => i.id === selectedId) ?? intervalList[0];

  const pair = buildStudyIntervalPair(rootWithOct, activeInterval, direction);
  const cStyle = CONSONANCE_STYLE[activeInterval.consonance];

  // Complementary inversion (simple intervals)
  const inversionDef = activeInterval.inversionId
    ? SIMPLE_INTERVALS.find((i) => i.id === activeInterval.inversionId)
    : undefined;
  const inversionPair = inversionDef
    ? buildStudyIntervalPair(
        { letterIndex: pair[1].letterIndex, accidental: pair[1].accidental, octave: Math.min(pair[1].octave, 4) },
        inversionDef,
        direction
      )
    : undefined;

  const playPair = (notes: [typeof pair[0], typeof pair[1]], mode = playMode, color = cStyle.text) => {
    const midi = notes.map((n) => n.midi);
    onActiveNotesChange(midi, color);
    audioEngine.playInterval(midi[0], midi[1], mode);
    window.setTimeout(() => onActiveNotesChange([], undefined), mode === 'melodic' ? 1350 : 1050);
  };

  const handleSelectInterval = (id: string) => {
    setSelectedId(id);
    const next = intervalList.find((i) => i.id === id);
    if (!next) return;
    const nextPair = buildStudyIntervalPair(rootWithOct, next, direction);
    playPair(nextPair, playMode, CONSONANCE_STYLE[next.consonance].text);
  };

  const handleSelectRoot = (pc: number) => {
    setRootPC(pc);
    const entry = ROOT_OPTIONS.find((r) => r.pc === pc) ?? ROOT_OPTIONS[0];
    const nextRoot = { ...(useFlats ? entry.flat : entry.sharp), octave: startOctave };
    const nextPair = buildStudyIntervalPair(nextRoot, activeInterval, direction);
    playPair(nextPair, playMode, cStyle.text);
  };

  const firstEnh = getEnharmonicCounterpart(pair[0]);
  const secondEnh = getEnharmonicCounterpart(pair[1]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Interactive Stage */}
      <section className="lg:col-span-7 bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs text-[#6E7784] mb-1">
              {direction === 'asc' ? 'Ascendente' : 'Descendente'} · Desde {formatNoteName(pair[0], notation)}
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-medium text-[#14181F] tracking-tight">
              Intervalos musicales
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setScope('simple');
                setSelectedId('M3');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'simple' ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
              }`}
            >
              Simples (1.ª–8.ª)
            </button>
            <button
              type="button"
              onClick={() => {
                setScope('compound');
                setSelectedId('M9');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'compound' ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
              }`}
            >
              Compuestos (9.ª–13.ª)
            </button>
          </div>
        </div>

        {/* Chromatic Root Picker (supports sharps & flats) */}
        <div className="mb-5">
          <div className="text-xs font-medium text-[#525A66] mb-2">Nota de partida</div>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
            {ROOT_OPTIONS.map((opt) => {
              const pairName = getChromaticPair(opt.pc, notation);
              const isSelected = rootPC === opt.pc;
              const label =
                !pairName.isAltered
                  ? pairName.sharp
                  : accidentalDisplay === 'flats'
                    ? pairName.flat
                    : accidentalDisplay === 'sharps'
                      ? pairName.sharp
                      : `${pairName.sharp}/${pairName.flat}`;

              return (
                <button
                  key={opt.pc}
                  type="button"
                  onClick={() => handleSelectRoot(opt.pc)}
                  className={`py-2 px-1 rounded-md border text-[11px] font-medium transition-colors text-center cursor-pointer focus-ring leading-tight ${
                    isSelected
                      ? 'bg-[#1E4D7B] border-[#1E4D7B] text-white'
                      : pairName.isAltered
                        ? 'bg-[#FAFBFD] border-[#CFD5DE] text-[#39424E] hover:border-[#1E4D7B]'
                        : 'bg-white border-[#DFE3EA] text-[#14181F] hover:border-[#1E4D7B]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Direction & Articulation Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-5 border-b border-[#EAEDF2]">
          <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setDirection('asc');
                const nextPair = buildStudyIntervalPair({ ...rootSpell, octave: 4 }, activeInterval, 'asc');
                playPair(nextPair, playMode, cStyle.text);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                direction === 'asc' ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66]'
              }`}
            >
              Ascendente
            </button>
            <button
              type="button"
              onClick={() => {
                setDirection('desc');
                const nextPair = buildStudyIntervalPair({ ...rootSpell, octave: 5 }, activeInterval, 'desc');
                playPair(nextPair, playMode, cStyle.text);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                direction === 'desc' ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66]'
              }`}
            >
              Descendente
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setPlayMode('melodic');
                playPair(pair, 'melodic', cStyle.text);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                playMode === 'melodic' ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66]'
              }`}
            >
              Melódico
            </button>
            <button
              type="button"
              onClick={() => {
                setPlayMode('harmonic');
                playPair(pair, 'harmonic', cStyle.text);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                playMode === 'harmonic' ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66]'
              }`}
            >
              Armónico
            </button>
          </div>
        </div>

        {/* Interval Selection Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 mb-6">
          {intervalList.map((item) => {
            const isSelected = item.id === activeInterval.id;
            const cs = CONSONANCE_STYLE[item.consonance];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectInterval(item.id)}
                className="p-3 rounded-lg border text-left transition-colors duration-150 cursor-pointer focus-ring"
                style={{
                  borderColor: isSelected ? cs.border : '#DFE3EA',
                  backgroundColor: isSelected ? cs.bg : '#FFFFFF',
                }}
              >
                <div className="flex items-baseline justify-between gap-1">
                  <span className="font-mono-num text-sm font-semibold" style={{ color: cs.text }}>
                    {item.shortName}
                  </span>
                  <span className="font-mono-num text-[10.5px] text-[#6E7784]">
                    {item.semitones} st
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#14181F] mt-1 leading-tight">
                  {item.name}
                </div>
                <div className="text-[10.5px] text-[#6E7784] mt-0.5">
                  {item.tonesText}
                </div>
              </button>
            );
          })}
        </div>

        {/* Acoustic Classification Legend */}
        <div className="pt-4 border-t border-[#EAEDF2] flex flex-wrap items-center gap-5 text-xs text-[#525A66]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[#1E4D7B]" aria-hidden="true" />
            Consonancia perfecta (1J, 4J*, 5J, 8J)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[#266957]" aria-hidden="true" />
            Consonancia imperfecta (3m, 3M, 6m, 6M)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[#9F2A35]" aria-hidden="true" />
            Disonancia (2.ª, tritono, 7.ª)
          </span>
        </div>
      </section>

      {/* Right Analytical & Inversion Deck */}
      <aside className="lg:col-span-5 flex flex-col gap-6">
        <div className="bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-7 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium mb-1" style={{ color: cStyle.text }}>
                {activeInterval.consonanceLabel}
              </p>
              <h3 className="font-display text-3xl font-medium text-[#14181F] tracking-tight">
                {activeInterval.name}
              </h3>
              <p className="font-mono-num text-xs text-[#6E7784] mt-1">
                {activeInterval.tonesText} · {activeInterval.semitones} semitonos
              </p>
            </div>
            <button
              type="button"
              onClick={() => playPair(pair, playMode, cStyle.text)}
              className="px-3.5 py-2 text-xs font-medium text-white rounded-lg transition-opacity hover:opacity-90 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-ring"
              style={{ backgroundColor: cStyle.text }}
            >
              <Volume2 className="w-3.5 h-3.5" />
              Oír intervalo
            </button>
          </div>

          {/* Engraved SVG Staff */}
          <div className="bg-[#FAFBFD] border border-[#EAEDF2] rounded-lg pt-3 pb-4 px-2">
            <div className="flex items-center justify-between px-2 mb-1">
              <span className="text-[11px] font-medium text-[#6E7784]">Pentagrama</span>
              <div className="flex items-center gap-0.5 p-0.5 bg-[#EFF1F4] rounded-md" role="group" aria-label="Clave del pentagrama">
                {([
                  { id: 'treble', label: 'Sol' },
                  { id: 'bass', label: 'Fa' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setClef(opt.id)}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      clef === opt.id ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <MusicStaff
              notes={pair}
              mode={playMode === 'harmonic' ? 'chord' : 'melodic'}
              clef={clef}
              notation={notation}
              accentColor={cStyle.text}
              hideAccidentalsFromKey={false}
              showLabels
              compact
              caption={`${formatNoteName(pair[0], notation)}${pair[0].octave} → ${formatNoteName(pair[1], notation)}${pair[1].octave}`}
              onNoteClick={(note) => {
                onActiveNotesChange([note.midi], cStyle.text);
                audioEngine.playNote(note.midi, 1.0, 0.55);
                window.setTimeout(() => onActiveNotesChange([], undefined), 600);
              }}
            />
          </div>

          {/* Notes & Enharmonics */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#FAFBFD] border border-[#EAEDF2]">
              <div className="text-[#6E7784] mb-0.5">Nota inicial</div>
              <div className="text-sm font-semibold text-[#14181F]">
                {formatNoteName(pair[0], notation)}
                {firstEnh && (
                  <span className="font-mono-num text-xs font-normal text-[#6E7784] ml-1.5">
                    (= {formatNoteName(firstEnh, notation)})
                  </span>
                )}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#FAFBFD] border border-[#EAEDF2]">
              <div className="text-[#6E7784] mb-0.5">Nota destino</div>
              <div className="text-sm font-semibold text-[#14181F]">
                {formatNoteName(pair[1], notation)}
                {secondEnh && (
                  <span className="font-mono-num text-xs font-normal text-[#6E7784] ml-1.5">
                    (= {formatNoteName(secondEnh, notation)})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-sm text-[#525A66] leading-relaxed">
              {activeInterval.description}
            </p>
            <p className="text-xs text-[#6E7784] leading-relaxed">
              <strong className="text-[#14181F]">Función musical:</strong> {activeInterval.musicalRole}
            </p>
          </div>
        </div>

        {/* Complementary Inversion Card (Rule of 9) */}
        {inversionDef && inversionPair && (
          <div className="bg-white border border-[#DFE3EA] rounded-xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14181F]">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#1E4D7B]" />
                  Inversión complementaria
                </div>
                <p className="text-sm font-semibold text-[#1E4D7B] mt-1.5">
                  {inversionDef.name} ({inversionDef.semitones} semitonos)
                </p>
                <p className="font-mono-num text-xs text-[#6E7784] mt-0.5">
                  {activeInterval.inversionRule}
                </p>
              </div>
              <button
                type="button"
                onClick={() => playPair(inversionPair, playMode, CONSONANCE_STYLE[inversionDef.consonance].text)}
                className="px-3 py-1.5 text-xs font-medium text-[#1E4D7B] bg-[#E9F0F7] hover:bg-[#DAE5F1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Oír inversión
              </button>
            </div>
            <p className="mt-3 text-xs text-[#525A66] leading-relaxed">
              Al invertir un intervalo simple, la suma de los números diatónicos es siempre <strong>9</strong> y la suma de semitonos es <strong>12</strong> ({formatNoteName(inversionPair[0], notation)} → {formatNoteName(inversionPair[1], notation)}).
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
