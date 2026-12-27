import { useState } from 'react';
import {
  AccidentalDisplay,
  NotationSystem,
  getChromaticPair,
} from '../theory/musicEngine';
import { audioEngine } from '../theory/audioEngine';

interface PianoKeyboardProps {
  /** Pitch classes (0..11) to highlight softly across the keyboard */
  highlightPitchClasses?: number[];
  /** Specific MIDI notes to highlight strongly (e.g. chord or current note) */
  activeMidiNotes?: number[];
  /** Root pitch class (0..11) to emphasize with accent label */
  rootPitchClass?: number | null;
  /** Optional accent color for active notes */
  accentColor?: string;
  notation?: NotationSystem;
  preferFlats?: boolean;
  accidentalDisplay?: AccidentalDisplay;
  startMidi?: number; // Default 48 (C3)
  endMidi?: number;   // Default 76 (E5)
  onKeyPlay?: (midi: number) => void;
}

const IS_BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];

export function PianoKeyboard({
  highlightPitchClasses = [],
  activeMidiNotes = [],
  rootPitchClass = null,
  accentColor = '#1E4D7B',
  notation = 'latin',
  preferFlats = false,
  accidentalDisplay = 'both',
  startMidi = 48,
  endMidi = 76,
  onKeyPlay,
}: PianoKeyboardProps) {
  const [pressedMidi, setPressedMidi] = useState<number | null>(null);

  const keys: { midi: number; pc: number; isBlack: boolean; octave: number }[] = [];
  for (let m = startMidi; m <= endMidi; m++) {
    const pc = m % 12;
    keys.push({ midi: m, pc, isBlack: IS_BLACK[pc], octave: Math.floor(m / 12) - 1 });
  }

  const whiteKeys = keys.filter((k) => !k.isBlack);
  const whiteCount = whiteKeys.length;
  const whiteWidthPct = 100 / whiteCount;

  const handlePress = (midi: number) => {
    setPressedMidi(midi);
    audioEngine.playNote(midi, 1.1, 0.56);
    onKeyPlay?.(midi);
    window.setTimeout(() => {
      setPressedMidi((prev) => (prev === midi ? null : prev));
    }, 220);
  };

  let whiteIdx = 0;
  const blackPositions: { midi: number; pc: number; leftPct: number; octave: number }[] = [];
  for (const k of keys) {
    if (!k.isBlack) {
      whiteIdx++;
    } else {
      const leftPct = (whiteIdx - 0.32) * whiteWidthPct;
      blackPositions.push({ midi: k.midi, pc: k.pc, leftPct, octave: k.octave });
    }
  }

  const activeSet = new Set(activeMidiNotes);
  const highlightPCSet = new Set(highlightPitchClasses);

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div
        className="relative select-none min-w-[660px] h-[154px] bg-[#E2E6EC] rounded-b-lg p-[1px] border border-[#CFD5DE]"
        role="group"
        aria-label="Teclado de piano interactivo con enarmonía cromática"
      >
        {/* White keys */}
        <div className="flex h-full w-full">
          {whiteKeys.map((k) => {
            const isExactActive = activeSet.has(k.midi) || pressedMidi === k.midi;
            const isInSet = highlightPCSet.has(k.pc);
            const isRoot = rootPitchClass !== null && k.pc === rootPitchClass;
            const pair = getChromaticPair(k.pc, notation);

            return (
              <button
                key={k.midi}
                type="button"
                onClick={() => handlePress(k.midi)}
                className={`relative flex-1 h-full border-r last:border-r-0 border-[#D3D9E2] rounded-b-[4px] flex flex-col justify-end items-center pb-2.5 transition-colors duration-100 cursor-pointer focus-ring ${
                  isExactActive
                    ? 'piano-white-active'
                    : isInSet
                      ? 'bg-[#F0F4F8]'
                      : 'piano-white'
                }`}
                style={
                  isExactActive
                    ? { background: `linear-gradient(180deg, ${accentColor}26 0%, ${accentColor}44 100%)` }
                    : undefined
                }
                aria-label={`${pair.sharp}${k.octave}`}
              >
                <span
                  className={`text-[11px] leading-none font-medium transition-colors ${
                    isExactActive
                      ? 'font-semibold'
                      : isRoot
                        ? 'text-[#1E4D7B] font-semibold'
                        : isInSet
                          ? 'text-[#39424E]'
                          : 'text-[#8B94A1]'
                  }`}
                  style={isExactActive ? { color: accentColor } : undefined}
                >
                  {k.pc === 0 && !isInSet && !isExactActive ? `${pair.sharp}${k.octave}` : pair.sharp}
                </span>
              </button>
            );
          })}
        </div>

        {/* Black keys showing sharp & flat enharmonics */}
        {blackPositions.map((k) => {
          const isExactActive = activeSet.has(k.midi) || pressedMidi === k.midi;
          const isInSet = highlightPCSet.has(k.pc);
          const pair = getChromaticPair(k.pc, notation);
          const showBoth = accidentalDisplay === 'both';
          const singleLabel =
            accidentalDisplay === 'sharps'
              ? pair.sharp
              : accidentalDisplay === 'flats'
                ? pair.flat
                : preferFlats
                  ? pair.flat
                  : pair.sharp;

          return (
            <button
              key={k.midi}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePress(k.midi);
              }}
              style={{
                left: `${k.leftPct}%`,
                width: `${whiteWidthPct * 0.64}%`,
                ...(isExactActive ? { background: accentColor } : {}),
              }}
              className={`absolute top-0 h-[62%] z-10 rounded-b-[4px] flex flex-col justify-end items-center pb-1.5 px-0.5 transition-colors duration-100 cursor-pointer focus-ring border border-t-0 border-[#14181F] ${
                isExactActive
                  ? 'piano-black-active'
                  : isInSet
                    ? 'bg-[#364150]'
                    : 'piano-black'
              }`}
              aria-label={`${pair.sharp} o ${pair.flat}${k.octave}`}
            >
              {showBoth ? (
                <span className="flex flex-col items-center leading-[1.12] text-center">
                  <span
                    className={`text-[9.5px] font-medium ${
                      isExactActive || isInSet ? 'text-white' : 'text-white/85'
                    }`}
                  >
                    {pair.sharp}
                  </span>
                  <span
                    className={`text-[9.5px] font-normal ${
                      isExactActive || isInSet ? 'text-white/90' : 'text-white/65'
                    }`}
                  >
                    {pair.flat}
                  </span>
                </span>
              ) : (
                <span
                  className={`text-[10px] leading-none font-medium ${
                    isExactActive || isInSet ? 'text-white' : 'text-white/80'
                  }`}
                >
                  {singleLabel}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
