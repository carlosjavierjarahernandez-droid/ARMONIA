import { useState } from 'react';
import { Volume2, RotateCcw } from 'lucide-react';
import {
  AlteredTension,
  ChordComplexity,
  KeySignature,
  NotationSystem,
  SCALE_PATTERNS,
  ScaleType,
  TonalFunction,
  buildExtendedChord,
  formatNoteName,
  getDiatonicChordScale,
  getEnharmonicCounterpart,
  getKeyLabel,
} from '../theory/musicEngine';
import { audioEngine } from '../theory/audioEngine';
import { MusicStaff, StaffClef } from './MusicStaff';
import { ChromaticView } from './ChromaticView';

interface ChordsViewProps {
  keySig: KeySignature;
  scaleType: ScaleType;
  notation: NotationSystem;
  onScaleTypeChange: (type: ScaleType) => void;
  onActiveNotesChange: (midiNotes: number[], color?: string) => void;
}

const FUNCTION_COLORS: Record<TonalFunction, { text: string; bg: string; border: string }> = {
  tonic: { text: '#1E4D7B', bg: '#E9F0F7', border: '#1E4D7B' },
  subdominant: { text: '#266957', bg: '#E7F2EE', border: '#266957' },
  dominant: { text: '#9F2A35', bg: '#F9EBEB', border: '#9F2A35' },
};

const COMPLEXITY_OPTIONS: { id: ChordComplexity; label: string }[] = [
  { id: 'triad', label: 'Tríadas' },
  { id: 'seventh', label: '7.ª' },
  { id: 'ninth', label: '9.ª' },
  { id: 'eleventh', label: '11.ª' },
  { id: 'thirteenth', label: '13.ª' },
];

const ALTERED_TENSIONS: { id: AlteredTension; label: string; minComplexity: ChordComplexity }[] = [
  { id: 'b9', label: '♭9', minComplexity: 'ninth' },
  { id: '#9', label: '♯9', minComplexity: 'ninth' },
  { id: '#11', label: '♯11', minComplexity: 'eleventh' },
  { id: 'b13', label: '♭13', minComplexity: 'thirteenth' },
];

const COMPLEXITY_RANK: Record<ChordComplexity, number> = {
  triad: 0,
  seventh: 1,
  ninth: 2,
  eleventh: 3,
  thirteenth: 4,
};

export function ChordsView({
  keySig,
  scaleType,
  notation,
  onScaleTypeChange,
  onActiveNotesChange,
}: ChordsViewProps) {
  const [chordScope, setChordScope] = useState<'diatonic' | 'chromatic'>('diatonic');
  const [selectedDegree, setSelectedDegree] = useState<number>(1);
  const [complexity, setComplexity] = useState<ChordComplexity>('triad');
  const [degreeInversions, setDegreeInversions] = useState<Record<number, number>>({});
  const [degreeAlterations, setDegreeAlterations] = useState<Record<number, AlteredTension[]>>({});
  const [arpeggiated, setArpeggiated] = useState<boolean>(false);
  const [clef, setClef] = useState<StaffClef>('treble');

  const chordScaleType = getDiatonicChordScale(scaleType);

  const allChords = [1, 2, 3, 4, 5, 6, 7].map((deg) =>
    buildExtendedChord(
      keySig,
      chordScaleType,
      deg,
      complexity,
      degreeInversions[deg] ?? 0,
      degreeAlterations[deg] ?? [],
      4
    )
  );

  const activeChord = allChords[selectedDegree - 1];
  const activeAlts = degreeAlterations[selectedDegree] ?? [];
  const fColor = FUNCTION_COLORS[activeChord.tonalFunction];
  const mode = SCALE_PATTERNS[chordScaleType].modeBase;
  const hasAnyInversionOrAlt =
    Object.values(degreeInversions).some((v) => v > 0) ||
    Object.values(degreeAlterations).some((arr) => arr.length > 0);

  const playChord = (notes: number[], color: string, arp = arpeggiated) => {
    onActiveNotesChange(notes, color);
    audioEngine.playChord(notes, {
      arpeggiated: arp,
      durationSec: notes.length >= 5 ? 2.1 : 1.7,
      velocity: notes.length >= 5 ? 0.44 : 0.5,
      stepMs: 95,
    });
    window.setTimeout(() => onActiveNotesChange([], undefined), arp ? 1400 : 1050);
  };

  const handleSelectDegree = (deg: number) => {
    setSelectedDegree(deg);
    const chord = allChords[deg - 1];
    playChord(chord.voicedMidi, FUNCTION_COLORS[chord.tonalFunction].text);
  };

  const handleSelectInversion = (inv: number) => {
    setDegreeInversions((prev) => ({ ...prev, [selectedDegree]: inv }));
    const chord = buildExtendedChord(
      keySig,
      chordScaleType,
      selectedDegree,
      complexity,
      inv,
      activeAlts,
      4
    );
    playChord(chord.voicedMidi, FUNCTION_COLORS[chord.tonalFunction].text);
  };

  const handleToggleAlteration = (alt: AlteredTension, minComplexity: ChordComplexity) => {
    let nextComplexity = complexity;
    if (COMPLEXITY_RANK[complexity] < COMPLEXITY_RANK[minComplexity]) {
      nextComplexity = minComplexity;
      setComplexity(minComplexity);
    }

    const exists = activeAlts.includes(alt);
    let nextAlts = exists
      ? activeAlts.filter((a) => a !== alt)
      : [...activeAlts.filter((a) => !((alt === 'b9' && a === '#9') || (alt === '#9' && a === 'b9'))), alt];

    setDegreeAlterations((prev) => ({ ...prev, [selectedDegree]: nextAlts }));
    const chord = buildExtendedChord(
      keySig,
      chordScaleType,
      selectedDegree,
      nextComplexity,
      degreeInversions[selectedDegree] ?? 0,
      nextAlts,
      4
    );
    playChord(chord.voicedMidi, FUNCTION_COLORS[chord.tonalFunction].text);
  };

  const handleComplexityChange = (next: ChordComplexity) => {
    setComplexity(next);
    const maxInv = COMPLEXITY_RANK[next] + 2; // triad=2, 7th=3, 9th=4, 11th=5, 13th=6
    const nextInvs: Record<number, number> = {};
    for (const [k, v] of Object.entries(degreeInversions)) {
      nextInvs[Number(k)] = Math.min(v, maxInv);
    }
    setDegreeInversions(nextInvs);

    // Clear alterations that exceed the new complexity
    const nextAltsMap: Record<number, AlteredTension[]> = {};
    for (const [k, arr] of Object.entries(degreeAlterations)) {
      nextAltsMap[Number(k)] = arr.filter((a) => {
        const meta = ALTERED_TENSIONS.find((m) => m.id === a);
        return meta ? COMPLEXITY_RANK[next] >= COMPLEXITY_RANK[meta.minComplexity] : false;
      });
    }
    setDegreeAlterations(nextAltsMap);

    const chord = buildExtendedChord(
      keySig,
      chordScaleType,
      selectedDegree,
      next,
      nextInvs[selectedDegree] ?? 0,
      nextAltsMap[selectedDegree] ?? [],
      4
    );
    playChord(chord.voicedMidi, FUNCTION_COLORS[chord.tonalFunction].text);
  };

  const handleResetAll = () => {
    setDegreeInversions({});
    setDegreeAlterations({});
  };

  const scopeSwitcher = (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
        <button
          type="button"
          onClick={() => {
            audioEngine.stopAll();
            onActiveNotesChange([], undefined);
            setChordScope('diatonic');
          }}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer focus-ring ${
            chordScope === 'diatonic'
              ? 'bg-white text-[#14181F] shadow-sm'
              : 'text-[#525A66] hover:text-[#14181F]'
          }`}
        >
          Diatónicos y extensiones
        </button>
        <button
          type="button"
          onClick={() => {
            audioEngine.stopAll();
            onActiveNotesChange([], undefined);
            setChordScope('chromatic');
          }}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer focus-ring ${
            chordScope === 'chromatic'
              ? 'bg-white text-[#9F2A35] shadow-sm'
              : 'text-[#525A66] hover:text-[#14181F]'
          }`}
        >
          Armonía cromática
        </button>
      </div>
      <p className="text-xs text-[#6E7784]">
        {chordScope === 'diatonic'
          ? 'Tríadas, 7.ª, 9.ª, 11.ª, 13.ª e inversiones'
          : 'Dominantes secundarias · Sustitutos tritonales · Napolitano · Sextas aumentadas'}
      </p>
    </div>
  );

  if (chordScope === 'chromatic') {
    return (
      <div>
        {scopeSwitcher}
        <ChromaticView
          keySig={keySig}
          mode={mode}
          notation={notation}
          onActiveNotesChange={onActiveNotesChange}
        />
      </div>
    );
  }

  return (
    <div>
      {scopeSwitcher}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Diatonic Chord Matrix with Extensions & Inversions */}
        <section className="lg:col-span-7 bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs text-[#6E7784] mb-1">
              Campo armónico · {getKeyLabel(keySig, mode, notation)}
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-medium text-[#14181F] tracking-tight">
              Acordes, extensiones e inversiones
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
            {COMPLEXITY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleComplexityChange(opt.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer focus-ring ${
                  complexity === opt.id ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scale context & reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E7784] mb-5">
          <div className="flex flex-wrap items-center gap-2">
            <span>Escala base:</span>
            {(['major', 'natural_minor', 'harmonic_minor', 'melodic_minor', 'dorian', 'phrygian', 'lydian', 'mixolydian'] as ScaleType[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onScaleTypeChange(st)}
                className={`font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  chordScaleType === st
                    ? 'text-[#1E4D7B] underline underline-offset-4'
                    : 'text-[#525A66] hover:text-[#14181F]'
                }`}
              >
                {SCALE_PATTERNS[st].shortLabel}
              </button>
            ))}
          </div>

          {hasAnyInversionOrAlt && (
            <button
              type="button"
              onClick={handleResetAll}
              className="text-xs text-[#6E7784] hover:text-[#14181F] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Restablecer
            </button>
          )}
        </div>

        {/* 7-degree Grid showing active inversion & extensions on every chord */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 mb-6">
          {allChords.map((chord) => {
            const isSelected = chord.degree === selectedDegree;
            const c = FUNCTION_COLORS[chord.tonalFunction];
            return (
              <button
                key={chord.degree}
                type="button"
                onClick={() => handleSelectDegree(chord.degree)}
                className="p-2.5 rounded-lg border text-center transition-colors duration-150 cursor-pointer focus-ring flex flex-col items-center justify-between min-h-[104px]"
                style={{
                  borderColor: isSelected ? c.border : '#DFE3EA',
                  backgroundColor: isSelected ? c.bg : '#FFFFFF',
                }}
              >
                <span
                  className="font-mono-num text-xs font-semibold leading-tight"
                  style={{ color: c.text }}
                >
                  {chord.roman}
                </span>
                <span className="text-[12.5px] font-semibold text-[#14181F] leading-tight mt-1 break-words max-w-full">
                  {notation === 'latin' ? chord.symbolLatin : chord.symbolAnglo}
                </span>
                <span className="text-[10.5px] text-[#6E7784] mt-1 leading-tight">
                  {chord.inversion === 0 ? 'Fund.' : `${chord.inversion}.ª inv.`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Comparison Matrix of Extensions & Inversions across all 7 degrees */}
        <div className="pt-5 border-t border-[#EAEDF2] overflow-x-auto">
          <h3 className="text-xs font-semibold text-[#14181F] mb-3">
            Resumen armónico de los siete grados ({COMPLEXITY_OPTIONS.find((o) => o.id === complexity)?.label})
          </h3>
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="border-b border-[#DFE3EA] text-[11px] font-medium text-[#6E7784]">
                <th className="pb-2 pr-2">Grado</th>
                <th className="pb-2 pr-2">Cifrado</th>
                <th className="pb-2 pr-2">Bajo</th>
                <th className="pb-2 pr-2">Notas (F → ext.)</th>
                <th className="pb-2 text-right">Función</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEDF2] text-xs">
              {allChords.map((chord) => {
                const isSelected = chord.degree === selectedDegree;
                const c = FUNCTION_COLORS[chord.tonalFunction];
                return (
                  <tr
                    key={chord.degree}
                    onClick={() => handleSelectDegree(chord.degree)}
                    className={`cursor-pointer transition-colors ${isSelected ? 'bg-[#F0F4F8]/70' : 'hover:bg-[#FAFBFD]'}`}
                  >
                    <td className="py-2 pr-2 font-mono-num font-semibold" style={{ color: c.text }}>
                      {chord.roman}
                    </td>
                    <td className="py-2 pr-2 font-semibold text-[#14181F] whitespace-nowrap">
                      {notation === 'latin' ? chord.symbolLatin : chord.symbolAnglo}
                    </td>
                    <td className="py-2 pr-2 text-[#525A66] whitespace-nowrap">
                      {formatNoteName(chord.bassNote, notation)} ({chord.figuredBass})
                    </td>
                    <td className="py-2 pr-2 text-[#525A66] font-mono-num">
                      {chord.tones.map((t) => formatNoteName(t.note, notation)).join(' ')}
                    </td>
                    <td className="py-2 text-right text-[#6E7784] whitespace-nowrap">
                      {chord.functionLabel}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Right: Detailed Chord Inspector (Staff, Inversions, Altered Tensions, Tone Table) */}
      <aside className="lg:col-span-5 bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-7 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: fColor.text }}>
              {activeChord.functionLabel} · {activeChord.qualityLabel}
            </p>
            <h3 className="font-display text-3xl font-medium text-[#14181F] tracking-tight">
              {notation === 'latin' ? activeChord.symbolLatin : activeChord.symbolAnglo}
            </h3>
            <p className="font-mono-num text-xs text-[#6E7784] mt-1">
              {activeChord.roman} · {activeChord.inversionLabel} ({activeChord.figuredBass})
            </p>
          </div>
          <button
            type="button"
            onClick={() => playChord(activeChord.voicedMidi, fColor.text)}
            className="px-3.5 py-2 text-xs font-medium text-white rounded-lg transition-opacity hover:opacity-90 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-ring"
            style={{ backgroundColor: fColor.text }}
          >
            <Volume2 className="w-3.5 h-3.5" />
            Oír acorde
          </button>
        </div>

        {/* Engraved Chord Staff */}
        <div className="bg-[#FAFBFD] border border-[#EAEDF2] rounded-lg pt-2.5 pb-3 px-2">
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
            keySignature={keySig}
            notes={activeChord.notes}
            mode="chord"
            clef={clef}
            notation={notation}
            accentColor={fColor.text}
            showLabels={false}
            compact
            caption={activeChord.notes.map((n) => `${formatNoteName(n, notation)}${n.octave}`).join(' – ')}
            onNoteClick={(note) => {
              onActiveNotesChange([note.midi], fColor.text);
              audioEngine.playNote(note.midi, 1.0, 0.55);
              window.setTimeout(() => onActiveNotesChange([], undefined), 600);
            }}
          />
        </div>

        {/* Full Inversions Selector (every tone in chord can be bass) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#14181F]">Inversión (nota en el bajo)</span>
            <span className="text-xs text-[#6E7784]">
              Bajo: <strong className="text-[#14181F]">{formatNoteName(activeChord.bassNote, notation)}</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
            {activeChord.bassOptions.map((opt) => (
              <button
                key={opt.inversion}
                type="button"
                onClick={() => handleSelectInversion(opt.inversion)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer focus-ring flex-1 min-w-[62px] ${
                  activeChord.inversion === opt.inversion
                    ? 'bg-white text-[#14181F] shadow-sm'
                    : 'text-[#525A66] hover:text-[#14181F]'
                }`}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Altered Tensions Quick Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EAEDF2]">
          <span className="text-xs font-semibold text-[#14181F]">Tensiones alteradas</span>
          <div className="flex items-center gap-1.5">
            {ALTERED_TENSIONS.map((t) => {
              const isOn = activeAlts.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleToggleAlteration(t.id, t.minComplexity)}
                  className={`px-2.5 py-1 text-xs font-mono-num font-medium rounded-md border transition-colors cursor-pointer ${
                    isOn
                      ? 'bg-[#9F2A35] border-[#9F2A35] text-white'
                      : 'bg-white border-[#DFE3EA] text-[#525A66] hover:border-[#9F2A35]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Articulation Toggle */}
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-[#525A66]">Articulación</span>
          <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setArpeggiated(false);
                playChord(activeChord.voicedMidi, fColor.text, false);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                !arpeggiated ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66]'
              }`}
            >
              Bloque
            </button>
            <button
              type="button"
              onClick={() => {
                setArpeggiated(true);
                playChord(activeChord.voicedMidi, fColor.text, true);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                arpeggiated ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66]'
              }`}
            >
              Arpegio
            </button>
          </div>
        </div>

        {/* Detailed Chord Tones & Extensions Breakdown */}
        <div className="pt-3 border-t border-[#EAEDF2]">
          <div className="text-xs font-semibold text-[#14181F] mb-2">
            Estructura y extensiones del acorde
          </div>
          <div className="divide-y divide-[#EAEDF2]">
            {activeChord.tones.map((t, idx) => {
              const eq = getEnharmonicCounterpart(t.note);
              return (
                <button
                  key={`${t.shortRole}-${idx}`}
                  type="button"
                  onClick={() => {
                    onActiveNotesChange([t.note.midi], fColor.text);
                    audioEngine.playNote(t.note.midi, 0.95, 0.55);
                    window.setTimeout(() => onActiveNotesChange([], undefined), 600);
                  }}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left hover:bg-[#F7F8FA] px-1.5 -mx-1.5 rounded transition-colors cursor-pointer"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className={`font-mono-num text-xs font-semibold w-8 ${
                        t.isExtension ? 'text-[#266957]' : 'text-[#1E4D7B]'
                      }`}
                    >
                      {t.shortRole}
                    </span>
                    <span className="text-xs font-semibold text-[#14181F]">
                      {formatNoteName(t.note, notation)}
                    </span>
                    {eq && (
                      <span className="text-[11px] text-[#6E7784] font-mono-num">
                        (= {formatNoteName(eq, notation)})
                      </span>
                    )}
                    {t.isBass && (
                      <span className="text-[11px] text-[#9F2A35] font-medium">
                        Bajo
                      </span>
                    )}
                  </div>
                  <span className="font-mono-num text-[11px] text-[#6E7784] whitespace-nowrap">
                    {t.intervalLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
      </div>
    </div>
  );
}
