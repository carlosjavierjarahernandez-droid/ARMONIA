import { useMemo, useState } from 'react';
import { Volume2, Play } from 'lucide-react';
import {
  KeySignature,
  Mode,
  NotationSystem,
  formatNoteName,
  getEnharmonicCounterpart,
  getKeyLabel,
} from '../theory/musicEngine';
import {
  ChromaticFamily,
  buildChromaticHarmonyItems,
} from '../theory/chromaticHarmony';
import { audioEngine } from '../theory/audioEngine';
import { MusicStaff } from './MusicStaff';

interface ChromaticViewProps {
  keySig: KeySignature;
  mode: Mode;
  notation: NotationSystem;
  onActiveNotesChange: (midiNotes: number[], color?: string) => void;
}

const FAMILIES: { id: ChromaticFamily; label: string; subtitle: string }[] = [
  { id: 'secondary', label: 'Dominantes secundarias', subtitle: 'V⁷/ii · V⁷/iii · V⁷/IV · V⁷/V · V⁷/vi' },
  { id: 'tritone', label: 'Sustitutos tritonales', subtitle: 'subV⁷ · subV⁷/ii · subV⁷/V' },
  { id: 'neapolitan', label: 'Napolitano', subtitle: 'N⁶ (♭II⁶) · ♭II' },
  { id: 'aug6', label: 'Sextas aumentadas', subtitle: 'It⁺⁶ · Fr⁺⁶ · Ger⁺⁶' },
];

export function ChromaticView({
  keySig,
  mode,
  notation,
  onActiveNotesChange,
}: ChromaticViewProps) {
  const [family, setFamily] = useState<ChromaticFamily>('secondary');
  const [selectedId, setSelectedId] = useState<string>('sec_5');
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [arpeggiated, setArpeggiated] = useState<boolean>(false);

  const allItems = useMemo(
    () => buildChromaticHarmonyItems(keySig, mode, notation),
    [keySig, mode, notation]
  );

  const familyItems = allItems.filter((item) => item.family === family);
  const activeItem =
    familyItems.find((item) => item.id === selectedId) ?? familyItems[0];

  const handleSelectFamily = (next: ChromaticFamily) => {
    audioEngine.stopAll();
    setActiveStepIdx(null);
    setFamily(next);
    const first = allItems.find((i) => i.family === next);
    if (first) setSelectedId(first.id);
  };

  const playChord = (midi: number[], color = '#9F2A35') => {
    audioEngine.stopAll();
    setActiveStepIdx(null);
    onActiveNotesChange(midi, color);
    audioEngine.playChord(midi, {
      arpeggiated,
      durationSec: 1.7,
      velocity: 0.48,
      stepMs: 95,
    });
    window.setTimeout(() => onActiveNotesChange([], undefined), arpeggiated ? 1300 : 1000);
  };

  const playResolution = () => {
    if (!activeItem) return;
    const seq = activeItem.contextChords.map((c) => c.midi);
    audioEngine.playProgression(seq, 72, {
      arpeggiated: false,
      onStep: (idx) => {
        if (idx === null) {
          setActiveStepIdx(null);
          onActiveNotesChange([], undefined);
        } else {
          setActiveStepIdx(idx);
          const role = activeItem.contextChords[idx].role;
          const color = role === 'chromatic' ? '#9F2A35' : role === 'setup' ? '#1E4D7B' : '#266957';
          onActiveNotesChange(seq[idx], color);
        }
      },
    });
  };

  if (!activeItem) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Stage: Family Selector + Chord Cards + Resolution Progression */}
      <section className="lg:col-span-7 bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs text-[#6E7784] mb-1">
              Armonía cromática · {getKeyLabel(keySig, mode, notation)}
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-medium text-[#14181F] tracking-tight">
              {FAMILIES.find((f) => f.id === family)?.label}
            </h2>
          </div>

          <button
            type="button"
            onClick={playResolution}
            className="px-4 py-2 text-xs font-medium text-white bg-[#9F2A35] hover:bg-[#82212B] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-ring"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Oír resolución
          </button>
        </div>

        {/* Family Tabs */}
        <div className="flex flex-wrap items-center gap-4 border-b border-[#EAEDF2] mb-5 text-xs sm:text-sm font-medium">
          {FAMILIES.map((f) => {
            const isActive = family === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleSelectFamily(f.id)}
                className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'text-[#9F2A35] border-[#9F2A35]'
                    : 'text-[#525A66] border-transparent hover:text-[#14181F]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Family Chord List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-7">
          {familyItems.map((item) => {
            const isSelected = item.id === activeItem.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  playChord(item.voicedMidi, '#9F2A35');
                }}
                className={`p-4 rounded-lg border text-left transition-colors duration-150 cursor-pointer focus-ring ${
                  isSelected
                    ? 'bg-[#F9EBEB] border-[#9F2A35]'
                    : 'bg-white border-[#DFE3EA] hover:border-[#9F2A35]/60'
                }`}
              >
                <div className="font-mono-num text-sm font-semibold text-[#9F2A35]">
                  {item.roman}
                </div>
                <div className="text-sm font-semibold text-[#14181F] mt-1 leading-tight">
                  {notation === 'latin' ? item.symbolLatin : item.symbolAnglo}
                </div>
                <div className="text-[11px] text-[#6E7784] mt-1 leading-snug">
                  {item.notes.map((n) => formatNoteName(n, notation)).join(' – ')}
                </div>
              </button>
            );
          })}
        </div>

        {/* Resolution Sequence Strip */}
        <div className="pt-5 border-t border-[#EAEDF2]">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="text-xs font-semibold text-[#14181F]">
              Resolución cadencial típica
            </h3>
            <span className="text-xs text-[#6E7784]">
              Pulsa un compás o «Oír resolución»
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {activeItem.contextChords.map((step, idx) => {
              const isPlayingStep = activeStepIdx === idx;
              const toneColor =
                step.role === 'chromatic'
                  ? '#9F2A35'
                  : step.role === 'setup'
                    ? '#1E4D7B'
                    : '#266957';
              const toneBg =
                step.role === 'chromatic'
                  ? '#F9EBEB'
                  : step.role === 'setup'
                    ? '#E9F0F7'
                    : '#E7F2EE';

              return (
                <button
                  key={`${step.roman}-${idx}`}
                  type="button"
                  onClick={() => playChord(step.midi, toneColor)}
                  className="p-3 rounded-lg border text-center transition-colors cursor-pointer focus-ring"
                  style={{
                    borderColor: isPlayingStep ? toneColor : '#DFE3EA',
                    backgroundColor: isPlayingStep ? toneBg : '#FFFFFF',
                  }}
                >
                  <div className="font-mono-num text-xs font-semibold" style={{ color: toneColor }}>
                    {step.roman}
                  </div>
                  <div className="text-xs font-semibold text-[#14181F] mt-1 truncate">
                    {notation === 'latin' ? step.symbolLatin : step.symbolAnglo}
                  </div>
                  <div className="text-[10.5px] text-[#6E7784] mt-0.5">
                    {step.role === 'setup' ? 'Estable' : step.role === 'chromatic' ? 'Cromático' : 'Resolución'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right Deck: Inspector, Staff, Enharmonic Notes & Theory */}
      <aside className="lg:col-span-5 bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-7 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#9F2A35] mb-1">
              {activeItem.roman}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#14181F] tracking-tight">
              {activeItem.name}
            </h3>
            <p className="font-mono-num text-xs text-[#6E7784] mt-1">
              {notation === 'latin' ? activeItem.symbolLatin : activeItem.symbolAnglo}
            </p>
          </div>
          <button
            type="button"
            onClick={() => playChord(activeItem.voicedMidi, '#9F2A35')}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#9F2A35] hover:bg-[#82212B] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-ring"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Oír acorde
          </button>
        </div>

        {/* Engraved Staff (shows ALL accidentals explicitly so chromatic notes are unmistakable) */}
        <div className="bg-[#FAFBFD] border border-[#EAEDF2] rounded-lg py-3 px-2">
          <MusicStaff
            keySignature={keySig}
            notes={activeItem.notes}
            mode="chord"
            notation={notation}
            accentColor="#9F2A35"
            hideAccidentalsFromKey={false}
            showLabels={false}
            compact
            caption={activeItem.notes.map((n) => formatNoteName(n, notation)).join(' – ')}
            onNoteClick={(note) => {
              onActiveNotesChange([note.midi], '#9F2A35');
              audioEngine.playNote(note.midi, 1.0, 0.55);
              window.setTimeout(() => onActiveNotesChange([], undefined), 600);
            }}
          />
        </div>

        {/* Articulation toggle */}
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-[#525A66]">Articulación</span>
          <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setArpeggiated(false);
                audioEngine.playChord(activeItem.voicedMidi, { arpeggiated: false, durationSec: 1.6, velocity: 0.48 });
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
                audioEngine.playChord(activeItem.voicedMidi, { arpeggiated: true, durationSec: 1.6, velocity: 0.48, stepMs: 110 });
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                arpeggiated ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66]'
              }`}
            >
              Arpegio
            </button>
          </div>
        </div>

        {/* Notes & Enharmonics */}
        <div className="pt-3 border-t border-[#EAEDF2] divide-y divide-[#EAEDF2]">
          {activeItem.notes.map((n, idx) => {
            const eq = getEnharmonicCounterpart(n);
            return (
              <button
                key={`${n.midi}-${idx}`}
                type="button"
                onClick={() => {
                  onActiveNotesChange([n.midi], '#9F2A35');
                  audioEngine.playNote(n.midi, 0.95, 0.55);
                  window.setTimeout(() => onActiveNotesChange([], undefined), 600);
                }}
                className="w-full py-2 flex items-center justify-between text-left hover:bg-[#F7F8FA] px-1.5 -mx-1.5 rounded transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-[#14181F]">
                  {formatNoteName(n, notation)}
                  {eq && (
                    <span className="font-mono-num text-[11px] font-normal text-[#6E7784] ml-1.5">
                      (= {formatNoteName(eq, notation)})
                    </span>
                  )}
                </span>
                <span className="font-mono-num text-[11px] text-[#6E7784]">
                  {idx === 0 ? 'Bajo' : `Voz ${idx + 1}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Analytical Explanation */}
        <div className="pt-3 border-t border-[#EAEDF2] space-y-2">
          <div className="text-xs font-medium text-[#1E4D7B]">
            {activeItem.keyFeature}
          </div>
          {activeItem.sharedTritone && (
            <div className="text-xs font-mono-num text-[#266957]">
              {activeItem.sharedTritone}
            </div>
          )}
          <p className="text-sm text-[#525A66] leading-relaxed">
            {activeItem.explanation}
          </p>
        </div>
      </aside>
    </div>
  );
}
