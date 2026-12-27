import { useState } from 'react';
import { Play, ArrowDownUp } from 'lucide-react';
import {
  KeySignature,
  NotationSystem,
  SCALE_PATTERNS,
  ScaleCategory,
  ScaleType,
  buildChromaticScale,
  buildScale,
  formatNoteName,
  getChromaticPair,
  getEnharmonicCounterpart,
  getKeyLabel,
} from '../theory/musicEngine';
import { audioEngine } from '../theory/audioEngine';
import { MusicStaff } from './MusicStaff';

interface ScalesViewProps {
  keySig: KeySignature;
  scaleType: ScaleType;
  notation: NotationSystem;
  onScaleTypeChange: (type: ScaleType) => void;
  onActiveNotesChange: (midiNotes: number[], color?: string) => void;
}

const SCALE_CATEGORIES: { id: ScaleCategory; label: string; types: ScaleType[] }[] = [
  {
    id: 'tonal',
    label: 'Tonales',
    types: ['major', 'natural_minor', 'harmonic_minor', 'melodic_minor'],
  },
  {
    id: 'modal',
    label: 'Modales',
    types: ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'natural_minor', 'locrian'],
  },
  {
    id: 'pentatonic',
    label: 'Pentatónicas',
    types: ['pentatonic_major', 'pentatonic_minor'],
  },
  {
    id: 'blues',
    label: 'Blues',
    types: ['blues_minor', 'blues_major'],
  },
];

export function ScalesView({
  keySig,
  scaleType,
  notation,
  onScaleTypeChange,
  onActiveNotesChange,
}: ScalesViewProps) {
  const [selectedFamily, setSelectedFamily] = useState<ScaleCategory>(() => SCALE_PATTERNS[scaleType].category);
  const [activeDegreeIdx, setActiveDegreeIdx] = useState<number | null>(null);
  const [chromaticIdx, setChromaticIdx] = useState<number | null>(null);
  const [chromaticDir, setChromaticDir] = useState<'asc' | 'desc'>('asc');
  const [tempo, setTempo] = useState(112);

  const degrees = buildScale(keySig, scaleType, 4);
  const chromaticAsc = buildChromaticScale('asc', 4);
  const chromaticDesc = buildChromaticScale('desc', 4);
  const patternInfo = SCALE_PATTERNS[scaleType];
  const activeMode = patternInfo.modeBase;
  const degreeRows = degrees.slice(0, -1);

  const currentFamilyObj =
    SCALE_CATEGORIES.find((c) => c.id === selectedFamily) ?? SCALE_CATEGORIES[0];

  const handleSelectFamily = (catId: ScaleCategory) => {
    setSelectedFamily(catId);
    const fam = SCALE_CATEGORIES.find((c) => c.id === catId);
    if (fam && !fam.types.includes(scaleType)) {
      audioEngine.stopAll();
      setActiveDegreeIdx(null);
      onScaleTypeChange(fam.types[0]);
    }
  };

  const handlePlayScale = (descending = false) => {
    setChromaticIdx(null);
    const seq = descending ? [...degrees].reverse() : degrees;
    audioEngine.playScale(
      seq.map((d) => d.note.midi),
      tempo,
      (idx) => {
        if (idx === null) {
          setActiveDegreeIdx(null);
          onActiveNotesChange([], undefined);
        } else {
          const realIdx = descending ? degrees.length - 1 - idx : idx;
          const deg = degrees[realIdx];
          const color = deg.isBlueNote ? '#9F2A35' : deg.isCharacteristic ? '#266957' : '#1E4D7B';
          setActiveDegreeIdx(realIdx);
          onActiveNotesChange([deg.note.midi], color);
        }
      }
    );
  };

  const handlePlayChromatic = (direction: 'asc' | 'desc') => {
    setActiveDegreeIdx(null);
    setChromaticDir(direction);
    const seq = direction === 'asc' ? chromaticAsc : chromaticDesc;
    audioEngine.playScale(
      seq.map((n) => n.midi),
      Math.max(108, tempo),
      (idx) => {
        if (idx === null) {
          setChromaticIdx(null);
          onActiveNotesChange([], undefined);
        } else {
          setChromaticIdx(idx);
          onActiveNotesChange([seq[idx].midi], direction === 'asc' ? '#1E4D7B' : '#266957');
        }
      }
    );
  };

  const handlePlayDegree = (idx: number) => {
    const deg = degrees[idx];
    const color = deg.isBlueNote ? '#9F2A35' : deg.isCharacteristic ? '#266957' : '#1E4D7B';
    setActiveDegreeIdx(idx);
    setChromaticIdx(null);
    onActiveNotesChange([deg.note.midi], color);
    audioEngine.playNote(deg.note.midi, 1.15, 0.56);
    window.setTimeout(() => {
      setActiveDegreeIdx((prev) => (prev === idx ? null : prev));
      onActiveNotesChange([], undefined);
    }, 650);
  };

  const intervalPattern = degreeRows.map((d) => d.stepLabel).join(' – ');

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Interactive Stage */}
        <section className="lg:col-span-8 bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <p className="text-xs text-[#6E7784] mb-1">
                {getKeyLabel(keySig, activeMode, notation)} · {degreeRows.length} notas · {intervalPattern}
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-medium text-[#14181F] tracking-tight">
                {patternInfo.label}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handlePlayScale(false)}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1E4D7B] hover:bg-[#173D61] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-ring"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Ascendente
              </button>
              <button
                type="button"
                onClick={() => handlePlayScale(true)}
                className="px-3.5 py-2 text-xs font-medium text-[#14181F] bg-[#EFF1F4] hover:bg-[#E3E7EE] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-ring"
              >
                <ArrowDownUp className="w-3.5 h-3.5" />
                Descendente
              </button>
            </div>
          </div>

          {/* Family Selector Tabs */}
          <div className="flex flex-wrap items-center gap-5 border-b border-[#EAEDF2] mb-4 text-sm font-medium">
            {SCALE_CATEGORIES.map((cat) => {
              const isActive = selectedFamily === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectFamily(cat.id)}
                  className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'text-[#1E4D7B] border-[#1E4D7B]'
                      : 'text-[#525A66] border-transparent hover:text-[#14181F]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Specific Scale Selector within active family */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg w-fit mb-6">
            {currentFamilyObj.types.map((type) => (
              <button
                key={`${currentFamilyObj.id}-${type}`}
                type="button"
                onClick={() => {
                  audioEngine.stopAll();
                  setActiveDegreeIdx(null);
                  onScaleTypeChange(type);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-ring ${
                  scaleType === type
                    ? 'bg-white text-[#14181F] shadow-sm'
                    : 'text-[#525A66] hover:text-[#14181F]'
                }`}
              >
                {SCALE_PATTERNS[type].shortLabel}
              </button>
            ))}
          </div>

          {/* Engraved SVG Staff */}
          <div className="py-5 px-2 bg-[#FAFBFD] border border-[#EAEDF2] rounded-lg mb-6">
            <MusicStaff
              keySignature={keySig}
              notes={degrees.map((d) => d.note)}
              mode="melodic"
              activeIndex={activeDegreeIdx}
              notation={notation}
              accentColor={
                activeDegreeIdx !== null && degrees[activeDegreeIdx]?.isBlueNote
                  ? '#9F2A35'
                  : activeDegreeIdx !== null && degrees[activeDegreeIdx]?.isCharacteristic
                    ? '#266957'
                    : '#1E4D7B'
              }
              hideAccidentalsFromKey={patternInfo.category !== 'blues' && patternInfo.category !== 'modal'}
              caption="Pulsa cualquier nota en el pentagrama para escuchar su altura."
              onNoteClick={(_, idx) => handlePlayDegree(idx)}
            />
          </div>

          {/* Interval Rhythm Strip (S / T / 1½T) */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
            {degrees.map((d, idx) => {
              const isActive = activeDegreeIdx === idx;
              const isBlue = Boolean(d.isBlueNote);
              const isChar = Boolean(d.isCharacteristic);

              const cardStyle = isActive
                ? 'bg-[#E9F0F7] border-[#1E4D7B] text-[#1E4D7B]'
                : isBlue
                  ? 'bg-[#F9EBEB] border-[#9F2A35]/45 text-[#9F2A35]'
                  : isChar
                    ? 'bg-[#E7F2EE] border-[#266957]/45 text-[#266957]'
                    : 'bg-white border-[#DFE3EA] hover:border-[#B8C1CE] text-[#14181F]';

              return (
                <div key={`${d.degree}-${idx}`} className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePlayDegree(idx)}
                    className={`min-w-[54px] px-2 py-2.5 rounded-lg border text-center transition-colors cursor-pointer focus-ring ${cardStyle}`}
                  >
                    <div className="text-sm font-semibold">
                      {formatNoteName(d.note, notation)}
                    </div>
                    <div className="font-mono-num text-[10.5px] opacity-80 mt-0.5">
                      {d.romanBase}
                    </div>
                  </button>
                  {idx < degreeRows.length && (
                    <span
                      className={`font-mono-num text-[10.5px] px-0.5 whitespace-nowrap ${
                        d.stepLabel === 'S'
                          ? 'text-[#9F2A35] font-semibold'
                          : d.stepLabel === '1½T' || d.stepLabel === '2T'
                            ? 'text-[#266957] font-semibold'
                            : 'text-[#6E7784]'
                      }`}
                    >
                      {d.stepLabel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right / Concept & Degree Table Deck */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white border border-[#DFE3EA] rounded-xl p-6">
            <h3 className="text-sm font-semibold text-[#14181F] mb-1">
              Fórmula y carácter
            </h3>
            <p className="font-mono-num text-xs text-[#1E4D7B] font-medium mb-3">
              {patternInfo.formulaLabel}
            </p>
            <p className="text-sm text-[#525A66] leading-relaxed">
              {patternInfo.description}
            </p>

            {(patternInfo.characteristicIndex !== undefined || patternInfo.blueNoteIndex !== undefined) && (
              <p className="mt-3 text-xs text-[#525A66]">
                {patternInfo.blueNoteIndex !== undefined ? (
                  <>
                    <span className="font-semibold text-[#9F2A35]">Blue note:</span>{' '}
                    {formatNoteName(degrees[patternInfo.blueNoteIndex].note, notation)} (grado {degrees[patternInfo.blueNoteIndex].romanBase}).
                  </>
                ) : patternInfo.characteristicIndex !== undefined ? (
                  <>
                    <span className="font-semibold text-[#266957]">Nota característica:</span>{' '}
                    {formatNoteName(degrees[patternInfo.characteristicIndex].note, notation)} ({degrees[patternInfo.characteristicIndex].intervalName}).
                  </>
                ) : null}
              </p>
            )}

            <div className="mt-5 pt-4 border-t border-[#EAEDF2]">
              <label className="flex items-center justify-between text-xs text-[#525A66] mb-2" htmlFor="scale-tempo">
                <span>Tempo de reproducción</span>
                <span className="font-mono-num font-medium text-[#14181F]">{tempo} BPM</span>
              </label>
              <input
                id="scale-tempo"
                type="range"
                min={68}
                max={160}
                step={4}
                value={tempo}
                onChange={(e) => setTempo(Number(e.target.value))}
                className="w-full accent-[#1E4D7B] cursor-pointer"
              />
            </div>
          </div>

          <div className="bg-white border border-[#DFE3EA] rounded-xl p-6">
            <h3 className="text-sm font-semibold text-[#14181F] mb-3">
              Notas y grados
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DFE3EA] text-[11px] font-medium text-[#6E7784]">
                    <th className="pb-2 pr-2">Grado</th>
                    <th className="pb-2 pr-2">Nota</th>
                    <th className="pb-2 pr-2">Rol</th>
                    <th className="pb-2 text-right">Intervalo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEDF2] text-sm">
                  {degreeRows.map((d, idx) => {
                    const isActive = activeDegreeIdx === idx;
                    const eq = getEnharmonicCounterpart(d.note);
                    return (
                      <tr
                        key={`${d.degree}-${idx}`}
                        onClick={() => handlePlayDegree(idx)}
                        className={`cursor-pointer transition-colors ${
                          isActive ? 'bg-[#E9F0F7]/70' : 'hover:bg-[#F7F8FA]'
                        }`}
                      >
                        <td
                          className="py-2.5 pr-2 font-mono-num text-xs font-semibold whitespace-nowrap"
                          style={{
                            color: d.isBlueNote ? '#9F2A35' : d.isCharacteristic ? '#266957' : '#1E4D7B',
                          }}
                        >
                          {d.romanBase}
                        </td>
                        <td className="py-2.5 pr-2 font-semibold text-[#14181F] whitespace-nowrap">
                          {formatNoteName(d.note, notation)}
                          {eq && (
                            <span className="font-mono-num text-[10.5px] font-normal text-[#6E7784] ml-1">
                              /{formatNoteName(eq, notation)}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-2 text-xs text-[#525A66]">
                          {d.degreeName}
                        </td>
                        <td className="py-2.5 text-right font-mono-num text-xs text-[#6E7784] whitespace-nowrap">
                          {d.intervalName}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </aside>
      </div>

      {/* Chromatic Enharmonic Equivalence Reference Section */}
      <section className="bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs text-[#6E7784] mb-1">
              12 semitonos iguales · Equivalencia entre sostenidos (♯) y bemoles (♭)
            </p>
            <h3 className="font-display text-xl md:text-2xl font-medium text-[#14181F] tracking-tight">
              Escala cromática y enarmonía
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePlayChromatic('asc')}
              className="px-3.5 py-2 text-xs font-medium text-[#1E4D7B] bg-[#E9F0F7] hover:bg-[#DAE5F1] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Subir con ♯
            </button>
            <button
              type="button"
              onClick={() => handlePlayChromatic('desc')}
              className="px-3.5 py-2 text-xs font-medium text-[#266957] bg-[#E7F2EE] hover:bg-[#D5E9E1] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
              Bajar con ♭
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2 mb-5">
          {Array.from({ length: 12 }, (_, pc) => {
            const pair = getChromaticPair(pc, notation);
            const midi = 60 + pc;
            const isActiveAsc = chromaticIdx === pc && chromaticDir === 'asc';
            const isActiveDesc = chromaticIdx === 12 - pc && chromaticDir === 'desc';
            const isActive = isActiveAsc || isActiveDesc;

            return (
              <button
                key={pc}
                type="button"
                onClick={() => {
                  onActiveNotesChange([midi], pair.isAltered ? '#266957' : '#1E4D7B');
                  audioEngine.playNote(midi, 0.95, 0.54);
                  window.setTimeout(() => onActiveNotesChange([], undefined), 600);
                }}
                className={`p-2.5 rounded-lg border text-center transition-colors cursor-pointer focus-ring min-h-[78px] flex flex-col items-center justify-center ${
                  isActive
                    ? 'bg-[#E9F0F7] border-[#1E4D7B]'
                    : pair.isAltered
                      ? 'bg-[#FAFBFD] border-[#CFD5DE] hover:border-[#1E4D7B]'
                      : 'bg-white border-[#DFE3EA] hover:border-[#1E4D7B]'
                }`}
              >
                {pair.isAltered ? (
                  <>
                    <span className="text-xs font-semibold text-[#1E4D7B] leading-tight">
                      {pair.sharp}
                    </span>
                    <span className="text-[10px] text-[#8B94A1] leading-none my-0.5">=</span>
                    <span className="text-xs font-semibold text-[#266957] leading-tight">
                      {pair.flat}
                    </span>
                  </>
                ) : (
                  <span className="text-sm font-semibold text-[#14181F]">
                    {pair.sharp}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[#6E7784] leading-relaxed">
          En la práctica tonal, la escala cromática suele escribirse con <strong className="text-[#1E4D7B]">sostenidos (♯) al ascender</strong> y con <strong className="text-[#266957]">bemoles (♭) al descender</strong>. Además existen enarmonías sobre teclas blancas: Mi♯ = Fa, Fa♭ = Mi, Si♯ = Do y Do♭ = Si.
        </p>
      </section>
    </div>
  );
}
