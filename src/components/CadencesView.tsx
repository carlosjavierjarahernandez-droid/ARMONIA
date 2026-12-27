import { useState } from 'react';
import { Play, Square, Plus, Trash2, RotateCcw } from 'lucide-react';
import {
  CADENCE_PRESETS,
  CadencePreset,
  ChordComplexity,
  KeySignature,
  NotationSystem,
  ProgressionStep,
  ScaleType,
  TonalFunction,
  buildAllDiatonicChords,
  buildExtendedChord,
  formatNoteName,
  getKeyLabel,
  voiceLeadProgression,
} from '../theory/musicEngine';
import { audioEngine } from '../theory/audioEngine';
import { MusicStaff } from './MusicStaff';

interface CadencesViewProps {
  keySig: KeySignature;
  notation: NotationSystem;
  onActiveNotesChange: (midiNotes: number[], color?: string) => void;
}

const FUNCTION_COLORS: Record<TonalFunction, { text: string; bg: string; border: string }> = {
  tonic: { text: '#1E4D7B', bg: '#E9F0F7', border: '#1E4D7B' },
  subdominant: { text: '#266957', bg: '#E7F2EE', border: '#266957' },
  dominant: { text: '#9F2A35', bg: '#F9EBEB', border: '#9F2A35' },
};

const EXT_OPTIONS: { id: ChordComplexity; label: string }[] = [
  { id: 'triad', label: 'Tríada' },
  { id: 'seventh', label: '7.ª' },
  { id: 'ninth', label: '9.ª' },
  { id: 'eleventh', label: '11.ª' },
  { id: 'thirteenth', label: '13.ª' },
];

export function CadencesView({
  keySig,
  notation,
  onActiveNotesChange,
}: CadencesViewProps) {
  const [selectedPreset, setSelectedPreset] = useState<CadencePreset>(CADENCE_PRESETS[0]);
  const [customMode, setCustomMode] = useState<boolean>(false);
  const [customScaleType, setCustomScaleType] = useState<ScaleType>('major');
  const [customSteps, setCustomSteps] = useState<ProgressionStep[]>([
    { degree: 1, inversion: 0, complexity: 'triad' },
    { degree: 4, inversion: 0, complexity: 'seventh' },
    { degree: 5, inversion: 0, complexity: 'ninth' },
    { degree: 1, inversion: 0, complexity: 'triad' },
  ]);
  const [stepOverrides, setStepOverrides] = useState<Record<number, { complexity?: ChordComplexity; inversion?: number }>>({});
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [tempo, setTempo] = useState<number>(84);
  const [arpeggiated, setArpeggiated] = useState<boolean>(false);

  const activeScaleType = customMode ? customScaleType : selectedPreset.scaleType;
  const rawSteps = customMode ? customSteps : selectedPreset.steps;
  const activeMode = activeScaleType === 'major' ? 'major' : 'minor';

  const resolvedSteps: ProgressionStep[] = rawSteps.map((s, idx) => {
    const ov = customMode ? undefined : stepOverrides[idx];
    const baseComp: ChordComplexity = s.complexity ?? (s.seventh ? 'seventh' : 'triad');
    return {
      ...s,
      complexity: ov?.complexity ?? baseComp,
      inversion: ov?.inversion ?? s.inversion ?? 0,
    };
  });

  const chords = resolvedSteps.map((s) =>
    buildExtendedChord(keySig, activeScaleType, s.degree, s.complexity ?? 'triad', s.inversion ?? 0, [], 4)
  );
  const voicings = chords.map((ch) => ch.voicedMidi);
  const fourVoice = voiceLeadProgression(chords);
  const paletteChords = buildAllDiatonicChords(keySig, activeScaleType, false);

  const playNotesForStep = (idx: number) =>
    chords[idx].complexity === 'triad' || chords[idx].complexity === 'seventh'
      ? fourVoice[idx]
      : voicings[idx];

  const handleStop = () => {
    audioEngine.stopAll();
    setIsPlaying(false);
    setActiveStepIdx(null);
    onActiveNotesChange([], undefined);
  };

  const handlePlay = () => {
    if (isPlaying) {
      handleStop();
      return;
    }
    if (chords.length === 0) return;
    setIsPlaying(true);
    const seq = chords.map((_, i) => playNotesForStep(i));
    audioEngine.playProgression(seq, tempo, {
      arpeggiated,
      onStep: (idx) => {
        if (idx === null) {
          setIsPlaying(false);
          setActiveStepIdx(null);
          onActiveNotesChange([], undefined);
        } else {
          setActiveStepIdx(idx);
          const color = FUNCTION_COLORS[chords[idx].tonalFunction].text;
          onActiveNotesChange(seq[idx], color);
        }
      },
    });
  };

  const handlePlaySingleStep = (idx: number) => {
    handleStop();
    setActiveStepIdx(idx);
    const notes = playNotesForStep(idx);
    const color = FUNCTION_COLORS[chords[idx].tonalFunction].text;
    onActiveNotesChange(notes, color);
    audioEngine.playChord(notes, {
      arpeggiated,
      durationSec: 1.65,
      velocity: notes.length >= 5 ? 0.42 : 0.48,
      stepMs: 90,
    });
    window.setTimeout(() => {
      setActiveStepIdx((prev) => (prev === idx ? null : prev));
      onActiveNotesChange([], undefined);
    }, 950);
  };

  const updateStepAt = (idx: number, patch: { complexity?: ChordComplexity; inversion?: number }) => {
    if (customMode) {
      setCustomSteps((prev) =>
        prev.map((step, i) => {
          if (i !== idx) return step;
          const nextComp = patch.complexity ?? step.complexity ?? (step.seventh ? 'seventh' : 'triad');
          const maxInv = nextComp === 'triad' ? 2 : nextComp === 'seventh' ? 3 : nextComp === 'ninth' ? 4 : nextComp === 'eleventh' ? 5 : 6;
          const nextInv = Math.min(patch.inversion ?? step.inversion ?? 0, maxInv);
          return { ...step, complexity: nextComp, inversion: nextInv, seventh: nextComp !== 'triad' };
        })
      );
    } else {
      setStepOverrides((prev) => {
        const cur = resolvedSteps[idx];
        const nextComp = patch.complexity ?? cur.complexity ?? 'triad';
        const maxInv = nextComp === 'triad' ? 2 : nextComp === 'seventh' ? 3 : nextComp === 'ninth' ? 4 : nextComp === 'eleventh' ? 5 : 6;
        const nextInv = Math.min(patch.inversion ?? cur.inversion ?? 0, maxInv);
        return { ...prev, [idx]: { complexity: nextComp, inversion: nextInv } };
      });
    }
    window.setTimeout(() => handlePlaySingleStep(idx), 20);
  };

  const currentIdx = activeStepIdx !== null && activeStepIdx < chords.length ? activeStepIdx : 0;
  const currentChord = chords[currentIdx];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Progression Stage */}
      <section className="lg:col-span-8 bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs text-[#6E7784] mb-1">
              {getKeyLabel(keySig, activeMode, notation)} · Conducción de voces, extensiones e inversiones
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-medium text-[#14181F] tracking-tight">
              {customMode ? 'Progresión personalizada' : selectedPreset.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={handlePlay}
            disabled={chords.length === 0}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E4D7B] hover:bg-[#173D61] disabled:opacity-50 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-ring"
          >
            {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            {isPlaying ? 'Detener' : 'Reproducir'}
          </button>
        </div>

        {/* Mode Switch */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
            <button
              type="button"
              onClick={() => {
                handleStop();
                setCustomMode(false);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !customMode ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
              }`}
            >
              Cadencias clásicas
            </button>
            <button
              type="button"
              onClick={() => {
                handleStop();
                setCustomMode(true);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                customMode ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
              }`}
            >
              Constructor libre
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#525A66]">
            <label htmlFor="cad-tempo" className="whitespace-nowrap">
              Tempo: <span className="font-mono-num font-medium text-[#14181F]">{tempo}</span>
            </label>
            <input
              id="cad-tempo"
              type="range"
              min={56}
              max={132}
              step={4}
              value={tempo}
              onChange={(e) => setTempo(Number(e.target.value))}
              className="w-24 accent-[#1E4D7B] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setArpeggiated((a) => !a)}
              className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                arpeggiated
                  ? 'border-[#1E4D7B] bg-[#E9F0F7] text-[#1E4D7B]'
                  : 'border-[#DFE3EA] text-[#525A66] hover:text-[#14181F]'
              }`}
            >
              {arpeggiated ? 'Arpegio' : 'Bloque'}
            </button>
          </div>
        </div>

        {/* Harmonic Timeline Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {chords.length === 0 ? (
            <div className="col-span-full py-10 text-center text-sm text-[#6E7784] border border-dashed border-[#CFD5DE] rounded-lg">
              Añade acordes desde la paleta inferior para construir tu progresión.
            </div>
          ) : (
            chords.map((chord, idx) => {
              const isActive = currentIdx === idx;
              const c = FUNCTION_COLORS[chord.tonalFunction];
              return (
                <div key={`${chord.degree}-${idx}`} className="relative group">
                  <button
                    type="button"
                    onClick={() => handlePlaySingleStep(idx)}
                    className="w-full p-4 rounded-lg border text-left transition-colors duration-150 cursor-pointer focus-ring"
                    style={{
                      borderColor: isActive ? c.border : '#DFE3EA',
                      backgroundColor: isActive ? c.bg : '#FFFFFF',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-semibold" style={{ color: c.text }}>
                        {chord.roman}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#6E7784]">
                        {idx + 1}
                      </span>
                    </div>
                    <div className="text-base font-semibold text-[#14181F] mt-1.5 leading-tight">
                      {notation === 'latin' ? chord.symbolLatin : chord.symbolAnglo}
                    </div>
                    <div className="text-[11px] text-[#6E7784] mt-1">
                      {chord.inversion === 0 ? chord.functionLabel : `${chord.inversion}.ª inv. (${chord.figuredBass})`}
                    </div>
                  </button>
                  {customMode && (
                    <button
                      type="button"
                      onClick={() => {
                        handleStop();
                        setCustomSteps((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      className="absolute top-2 right-2 p-1 text-[#6E7784] hover:text-[#9F2A35] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                      aria-label="Eliminar acorde"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Custom Builder Chord Palette */}
        {customMode ? (
          <div className="pt-5 border-t border-[#EAEDF2] mb-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3 text-xs text-[#6E7784]">
                <span>Añadir grado (máx. 8):</span>
                <button
                  type="button"
                  onClick={() => setCustomScaleType('major')}
                  className={`font-medium cursor-pointer ${customScaleType === 'major' ? 'text-[#1E4D7B] underline underline-offset-4' : 'text-[#525A66]'}`}
                >
                  Mayor
                </button>
                <button
                  type="button"
                  onClick={() => setCustomScaleType('harmonic_minor')}
                  className={`font-medium cursor-pointer ${customScaleType === 'harmonic_minor' ? 'text-[#1E4D7B] underline underline-offset-4' : 'text-[#525A66]'}`}
                >
                  Menor arm.
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleStop();
                  setCustomSteps([]);
                }}
                className="text-xs text-[#6E7784] hover:text-[#14181F] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Vaciar
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {paletteChords.map((pc) => (
                <button
                  key={pc.degree}
                  type="button"
                  disabled={customSteps.length >= 8}
                  onClick={() => {
                    setCustomSteps((prev) => [
                      ...prev,
                      { degree: pc.degree, complexity: pc.degree === 5 ? 'seventh' : 'triad', inversion: 0 },
                    ]);
                  }}
                  className="px-3 py-2 rounded-lg border border-[#DFE3EA] hover:border-[#1E4D7B] bg-white disabled:opacity-40 text-xs font-medium text-[#14181F] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-[#6E7784]" />
                  <span className="font-mono-num" style={{ color: FUNCTION_COLORS[pc.tonalFunction].text }}>
                    {pc.roman}{pc.degree === 5 ? '⁷' : ''}
                  </span>
                  <span className="text-[#525A66]">
                    {notation === 'latin' ? pc.symbolLatin : pc.symbolAnglo}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#525A66] leading-relaxed pt-4 border-t border-[#EAEDF2] mb-6">
            {selectedPreset.description}
          </p>
        )}

        {/* Per-Step Extension & Inversion Editor + Staff Preview */}
        {currentChord && (
          <div className="pt-5 border-t border-[#EAEDF2] flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="w-full sm:w-[260px] shrink-0 bg-[#FAFBFD] border border-[#EAEDF2] rounded-lg px-2 py-2">
                <MusicStaff
                  keySignature={keySig}
                  notes={currentChord.notes}
                  mode="chord"
                  notation={notation}
                  accentColor={FUNCTION_COLORS[currentChord.tonalFunction].text}
                  compact
                  showLabels={false}
                />
              </div>
              <div className="flex-1 w-full space-y-3">
                <div>
                  <div className="text-xs font-semibold" style={{ color: FUNCTION_COLORS[currentChord.tonalFunction].text }}>
                    Compás {currentIdx + 1} · {currentChord.functionLabel}
                  </div>
                  <div className="text-base font-semibold text-[#14181F] mt-0.5">
                    {currentChord.roman} — {notation === 'latin' ? currentChord.symbolLatin : currentChord.symbolAnglo}
                  </div>
                  <p className="text-xs text-[#6E7784] mt-0.5">
                    Notas: {currentChord.tones.map((t) => formatNoteName(t.note, notation)).join(' – ')}
                  </p>
                </div>

                {/* Inline extension picker for this chord */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#6E7784]">Extensión:</span>
                  <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#EFF1F4] rounded-md">
                    {EXT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateStepAt(currentIdx, { complexity: opt.id })}
                        className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                          currentChord.complexity === opt.id
                            ? 'bg-white text-[#14181F] shadow-sm'
                            : 'text-[#525A66] hover:text-[#14181F]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Inline inversion picker for this chord */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#6E7784]">Inversión:</span>
                  <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#EFF1F4] rounded-md">
                    {currentChord.bassOptions.map((opt) => (
                      <button
                        key={opt.inversion}
                        type="button"
                        onClick={() => updateStepAt(currentIdx, { inversion: opt.inversion })}
                        className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                          currentChord.inversion === opt.inversion
                            ? 'bg-white text-[#14181F] shadow-sm'
                            : 'text-[#525A66] hover:text-[#14181F]'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Right: Preset Library */}
      <aside className="lg:col-span-4 bg-white border border-[#DFE3EA] rounded-xl p-6">
        <h3 className="text-sm font-semibold text-[#14181F] mb-1">
          Repertorio armónico
        </h3>
        <p className="text-xs text-[#6E7784] mb-4">
          Selecciona una cadencia y personaliza las extensiones e inversiones de cada acorde.
        </p>

        <div className="divide-y divide-[#EAEDF2]">
          {CADENCE_PRESETS.map((preset) => {
            const isSelected = !customMode && selectedPreset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  handleStop();
                  setCustomMode(false);
                  setStepOverrides({});
                  setSelectedPreset(preset);
                }}
                className={`w-full py-3.5 text-left transition-colors rounded-lg px-2.5 -mx-2.5 cursor-pointer focus-ring ${
                  isSelected ? 'bg-[#E9F0F7]/70' : 'hover:bg-[#F7F8FA]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className={`text-sm font-medium ${isSelected ? 'text-[#1E4D7B]' : 'text-[#14181F]'}`}>
                    {preset.name}
                  </span>
                  <span className="text-[11px] text-[#6E7784] shrink-0">
                    {preset.mode === 'major' ? 'Mayor' : 'Menor'}
                  </span>
                </div>
                <div className="font-mono-num text-xs text-[#525A66] mt-0.5">
                  {preset.romanSummary}
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
