import {
  BASS_FLAT_STEPS,
  BASS_SHARP_STEPS,
  KeySignature,
  NotationSystem,
  SpelledNote,
  TREBLE_FLAT_STEPS,
  TREBLE_SHARP_STEPS,
  accidentalToSymbol,
  formatNoteName,
} from '../theory/musicEngine';

export type StaffClef = 'treble' | 'bass';

interface MusicStaffProps {
  keySignature?: KeySignature;
  notes: SpelledNote[];
  mode?: 'melodic' | 'chord';
  clef?: StaffClef;
  allowOctaveTransposition?: boolean;
  activeIndex?: number | null;
  accentColor?: string;
  notation?: NotationSystem;
  showLabels?: boolean;
  hideAccidentalsFromKey?: boolean;
  caption?: string;
  compact?: boolean;
  onNoteClick?: (note: SpelledNote, index: number) => void;
}

const LINE_SPACING = 11; // px between staff lines
const HALF_STEP = LINE_SPACING / 2; // 5.5 px per diatonic step

const CLEF_METRICS: Record<
  StaffClef,
  {
    topLineStep: number;
    bottomLineStep: number;
    middleLineStep: number;
    comfortableMin: number;
    comfortableMax: number;
    sharpSteps: number[];
    flatSteps: number[];
    label: string;
  }
> = {
  treble: {
    topLineStep: 38,    // F5
    bottomLineStep: 30, // E4
    middleLineStep: 34, // B4
    comfortableMin: 26, // A3 (2 ledgers below)
    comfortableMax: 42, // C6 (2 ledgers above)
    sharpSteps: TREBLE_SHARP_STEPS,
    flatSteps: TREBLE_FLAT_STEPS,
    label: 'clave de Sol',
  },
  bass: {
    topLineStep: 26,    // A3
    bottomLineStep: 18, // G2
    middleLineStep: 22, // D3
    comfortableMin: 14, // C2 (2 ledgers below)
    comfortableMax: 30, // E4 (2 ledgers above)
    sharpSteps: BASS_SHARP_STEPS,
    flatSteps: BASS_FLAT_STEPS,
    label: 'clave de Fa',
  },
};

function getYForStep(step: number, topLineY: number, topLineStep: number): number {
  return topLineY + (topLineStep - step) * HALF_STEP;
}

function getLedgerLinesForStep(step: number, bottomLineStep: number, topLineStep: number): number[] {
  const lines: number[] = [];
  if (step <= bottomLineStep - 2) {
    for (let s = bottomLineStep - 2; s >= step; s -= 2) {
      lines.push(s);
    }
  } else if (step >= topLineStep + 2) {
    for (let s = topLineStep + 2; s <= step; s += 2) {
      lines.push(s);
    }
  }
  return lines;
}

/**
 * Calcula una transposición de octava UNIFORME para todo el pasaje.
 * Nunca pliega notas individuales, evitando invertir intervalos, desordenar
 * acordes o romper el contorno de las escalas.
 */
function computeUniformOctaveShift(notes: SpelledNote[], clef: StaffClef): number {
  if (notes.length === 0) return 0;
  const metrics = CLEF_METRICS[clef];
  let minStep = Infinity;
  let maxStep = -Infinity;
  for (const n of notes) {
    if (n.diatonicStep < minStep) minStep = n.diatonicStep;
    if (n.diatonicStep > maxStep) maxStep = n.diatonicStep;
  }

  // Keep original written register whenever it sits comfortably within ~2 ledger lines
  // (allow up to 1 extra step above/below so D6 or G3 doesn't trigger unnecessary 8va/8vb)
  const overflowAtZero = Math.max(
    0,
    metrics.comfortableMin - minStep,
    maxStep - metrics.comfortableMax
  );
  if (overflowAtZero <= 1) return 0;

  let bestShift = 0;
  let bestScore = Infinity;

  for (const shift of [0, -1, 1, -2, 2]) {
    const sMin = minStep + shift * 7;
    const sMax = maxStep + shift * 7;
    const overflow = Math.max(
      0,
      metrics.comfortableMin - sMin,
      sMax - metrics.comfortableMax
    );
    const center = (sMin + sMax) / 2;
    const centerDist = Math.abs(center - metrics.middleLineStep);
    // Heavily prioritize eliminating excessive ledger lines; tie-break by smaller shift and centered register
    const score = overflow * 100 + Math.abs(shift) * 12 + centerDist;
    if (score < bestScore) {
      bestScore = score;
      bestShift = shift;
    }
  }

  return bestShift;
}

function getKeyExpectedAccidental(letterIndex: number, keySignature: KeySignature | undefined): number {
  if (!keySignature) return 0;
  const keyAcc = keySignature.accidentalNotes.find((a) => a.letterIndex === letterIndex);
  return keyAcc ? keyAcc.accidental : 0;
}

function formatOctavaLabel(octaveShift: number): string {
  if (octaveShift === -1) return '8va';
  if (octaveShift === 1) return '8vb';
  if (octaveShift === -2) return '15ma';
  if (octaveShift === 2) return '15mb';
  return '';
}

function getAccidentalVerticalOffset(acc: number): number {
  if (acc === -1 || acc === -2) return 4;
  if (acc === 0) return 5.2;
  if (acc === 2) return 4.8;
  return 5.5;
}

function getAccidentalFontSize(acc: number): number {
  if (acc === -2 || acc === 2) return 15;
  if (acc === 0) return 16;
  return 17;
}

export function MusicStaff({
  keySignature,
  notes,
  mode = 'melodic',
  clef = 'treble',
  allowOctaveTransposition = true,
  activeIndex = null,
  accentColor = '#1E4D7B',
  notation = 'latin',
  showLabels = true,
  hideAccidentalsFromKey = true,
  caption,
  compact = false,
  onNoteClick,
}: MusicStaffProps) {
  const metrics = CLEF_METRICS[clef];
  const octaveShift = allowOctaveTransposition ? computeUniformOctaveShift(notes, clef) : 0;
  const octavaText = formatOctavaLabel(octaveShift);

  // Uniformly transposed visual notes (original `notes[idx]` is preserved for labels & playback)
  const displayNotes: SpelledNote[] =
    octaveShift === 0
      ? notes
      : notes.map((n) => ({
          ...n,
          octave: n.octave + octaveShift,
          diatonicStep: n.diatonicStep + octaveShift * 7,
        }));

  // Compute contextual accidentals to display:
  // - Melodic mode tracks active alteration per diatonic line/space across the staff so restoring ♮ signs always appear.
  // - Chord mode compares against the key signature (or natural when hideAccidentalsFromKey=false).
  const displayedAccidentals: (number | null)[] = (() => {
    if (mode === 'melodic') {
      const stateByStep = new Map<number, number>();
      return displayNotes.map((note) => {
        const defaultAcc =
          hideAccidentalsFromKey && keySignature
            ? getKeyExpectedAccidental(note.letterIndex, keySignature)
            : 0;
        const current = stateByStep.has(note.diatonicStep)
          ? stateByStep.get(note.diatonicStep)!
          : defaultAcc;
        if (note.accidental === current) return null;
        stateByStep.set(note.diatonicStep, note.accidental);
        return note.accidental; // 0 prints natural ♮
      });
    }

    return displayNotes.map((note) => {
      if (!hideAccidentalsFromKey || !keySignature) {
        return note.accidental !== 0 ? note.accidental : null;
      }
      const expected = getKeyExpectedAccidental(note.letterIndex, keySignature);
      if (note.accidental === expected) return null;
      return note.accidental;
    });
  })();

  // For chord mode, compute horizontal offset if two adjacent notes form a second
  const chordOffsets: number[] = displayNotes.map(() => 0);
  if (mode === 'chord' && displayNotes.length > 1) {
    const sortedIndices = displayNotes
      .map((n, i) => ({ step: n.diatonicStep, i }))
      .sort((a, b) => a.step - b.step);
    for (let k = 1; k < sortedIndices.length; k++) {
      const prev = sortedIndices[k - 1];
      const curr = sortedIndices[k];
      if (curr.step - prev.step === 1 && chordOffsets[prev.i] === 0) {
        chordOffsets[curr.i] = 13;
      }
    }
  }

  // For chord mode, pack accidentals into non-colliding columns from top to bottom
  const accidentalColumns: number[] = displayNotes.map(() => 0);
  let maxAccCol = -1;
  if (mode === 'chord') {
    const placedByCol: number[][] = [];
    const sortedDesc = displayNotes
      .map((n, i) => ({ step: n.diatonicStep, i }))
      .sort((a, b) => b.step - a.step);

    for (const item of sortedDesc) {
      if (displayedAccidentals[item.i] === null) continue;
      let col = 0;
      while (col < placedByCol.length) {
        const hasCollision = placedByCol[col].some((s) => Math.abs(s - item.step) < 6);
        if (!hasCollision) break;
        col++;
      }
      if (!placedByCol[col]) placedByCol[col] = [];
      placedByCol[col].push(item.step);
      accidentalColumns[item.i] = col;
      if (col > maxAccCol) maxAccCol = col;
    }
  }

  // Measure vertical extent dynamically so stems, ledger lines, 8va/8vb brackets and labels NEVER clip
  let minVisStep = metrics.bottomLineStep;
  let maxVisStep = metrics.topLineStep;
  for (const n of displayNotes) {
    if (n.diatonicStep < minVisStep) minVisStep = n.diatonicStep;
    if (n.diatonicStep > maxVisStep) maxVisStep = n.diatonicStep;
  }

  const stemUpMaxOffset =
    mode === 'melodic'
      ? displayNotes.reduce((maxPx, n) => {
          const stemUp = n.diatonicStep < metrics.middleLineStep;
          if (!stemUp) return maxPx;
          const aboveTopPx = (n.diatonicStep - metrics.topLineStep) * HALF_STEP + 34;
          return Math.max(maxPx, aboveTopPx);
        }, 0)
      : 0;

  const stemDownMaxOffset =
    mode === 'melodic'
      ? displayNotes.reduce((maxPx, n) => {
          const stemUp = n.diatonicStep < metrics.middleLineStep;
          if (stemUp) return maxPx;
          const belowBottomPx = (metrics.bottomLineStep - n.diatonicStep) * HALF_STEP + 34;
          return Math.max(maxPx, belowBottomPx);
        }, 0)
      : 0;

  const noteAbovePx = Math.max(0, (maxVisStep - metrics.topLineStep) * HALF_STEP) + 14;
  const noteBelowPx = Math.max(0, (metrics.bottomLineStep - minVisStep) * HALF_STEP) + 14;

  const octavaTopPad = octaveShift < 0 ? 22 : 0;
  const octavaBottomPad = octaveShift > 0 ? 22 : 0;

  const baseTopPad = compact ? 30 : 38;
  const topLineY = Math.max(baseTopPad, noteAbovePx + 8, stemUpMaxOffset + 6) + octavaTopPad;
  const staffHeight = LINE_SPACING * 4;
  const labelsBottomPad = showLabels && mode === 'melodic' ? 24 : 8;
  const lowestContentOffset = Math.max(noteBelowPx, stemDownMaxOffset);
  const svgHeight = Math.ceil(
    topLineY + staffHeight + Math.max(compact ? 24 : 30, lowestContentOffset + 6) + octavaBottomPad + labelsBottomPad
  );

  // Key signature accidentals
  const ksCount = keySignature ? Math.abs(keySignature.accidentalsCount) : 0;
  const ksType = keySignature?.accidentalType ?? 'none';
  const ksSteps =
    ksType === 'sharp'
      ? metrics.sharpSteps.slice(0, ksCount)
      : ksType === 'flat'
        ? metrics.flatSteps.slice(0, ksCount)
        : [];

  const clefStartX = 22;
  const ksStartX = 58;
  const ksWidth = ksCount * 13;
  const notesStartX = ksStartX + ksWidth + (ksCount > 0 ? 18 : 12);

  const accLeftReserve = mode === 'chord' && maxAccCol >= 0 ? (maxAccCol + 1) * 13 + 12 : 0;
  const chordBaseX = notesStartX + accLeftReserve + 30;
  const svgWidth =
    mode === 'chord'
      ? Math.max(240, chordBaseX + 64)
      : Math.max(360, notesStartX + Math.max(1, notes.length) * 58 + 28);

  // Bracket horizontal span for 8va / 8vb
  const firstNoteX = mode === 'chord' ? chordBaseX : notesStartX + 20;
  const lastNoteX =
    mode === 'chord'
      ? chordBaseX + Math.max(...chordOffsets, 0)
      : notesStartX + Math.max(0, notes.length - 1) * 58 + 20;
  const bracketY =
    octaveShift < 0
      ? Math.min(topLineY - 18, getYForStep(maxVisStep, topLineY, metrics.topLineStep) - 18)
      : Math.max(
          topLineY + staffHeight + 20,
          getYForStep(minVisStep, topLineY, metrics.topLineStep) + 18
        );

  const labelY = Math.max(
    topLineY + staffHeight + (octaveShift > 0 ? 40 : 28),
    topLineY + staffHeight + lowestContentOffset + (octaveShift > 0 ? 28 : 16)
  );

  const transNote =
    octaveShift < 0
      ? `${octavaText}: suena ${Math.abs(octaveShift)} octava${Math.abs(octaveShift) > 1 ? 's' : ''} más agudo`
      : octaveShift > 0
        ? `${octavaText}: suena ${Math.abs(octaveShift)} octava${Math.abs(octaveShift) > 1 ? 's' : ''} más grave`
        : '';

  const combinedCaption = [caption, transNote].filter(Boolean).join(' · ');

  return (
    <div className="w-full">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto max-h-[210px] block select-none"
          role="img"
          aria-label={combinedCaption || `Pentagrama en ${metrics.label}`}
        >
          {/* Five horizontal staff lines */}
          {[0, 1, 2, 3, 4].map((lineIdx) => {
            const y = topLineY + lineIdx * LINE_SPACING;
            return (
              <line
                key={lineIdx}
                x1={14}
                x2={svgWidth - 14}
                y1={y}
                y2={y}
                stroke="#B8C1CE"
                strokeWidth="1"
              />
            );
          })}

          {/* Opening and closing bar lines */}
          <line x1={14} x2={14} y1={topLineY} y2={topLineY + staffHeight} stroke="#2B323E" strokeWidth="1.2" />
          <line x1={svgWidth - 14} x2={svgWidth - 14} y1={topLineY} y2={topLineY + staffHeight} stroke="#2B323E" strokeWidth="1.2" />

          {/* Clef (Treble or Bass) */}
          {clef === 'treble' ? (
            <g transform={`translate(${clefStartX}, ${topLineY - 12}) scale(0.84)`}>
              <text
                x="2"
                y="62"
                fontFamily="'Times New Roman', 'Noto Music', 'Bravura', Georgia, serif"
                fontSize="74"
                fill="#181D26"
              >
                𝄞
              </text>
            </g>
          ) : (
            <g transform={`translate(${clefStartX + 3}, ${topLineY + 1})`}>
              {/* Clean vector Bass Clef (F3 sits between the two dots) */}
              <circle cx="8" cy="11" r="4.2" fill="#181D26" />
              <path
                d="M 5 11 C 5 1.5, 22 -1, 24 11 C 25.5 22, 16 33, 5 39"
                fill="none"
                stroke="#181D26"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
              <circle cx="29.5" cy="5.5" r="2.2" fill="#181D26" />
              <circle cx="29.5" cy="16.5" r="2.2" fill="#181D26" />
            </g>
          )}

          {/* Key Signature Accidentals */}
          {ksSteps.map((step, i) => {
            const y = getYForStep(step, topLineY, metrics.topLineStep);
            const x = ksStartX + i * 13;
            return (
              <text
                key={`${clef}-${ksType}-${i}`}
                x={x}
                y={y + (ksType === 'sharp' ? 5.5 : 4)}
                fontFamily="'Noto Music', 'Bravura', Georgia, serif"
                fontSize={ksType === 'sharp' ? 18 : 19}
                fill="#1E242E"
                textAnchor="middle"
              >
                {ksType === 'sharp' ? '♯' : '♭'}
              </text>
            );
          })}

          {/* 8va / 8vb uniform transposition bracket */}
          {octaveShift !== 0 && displayNotes.length > 0 && (
            <g aria-label={transNote}>
              <text
                x={Math.max(notesStartX - 6, firstNoteX - 18)}
                y={bracketY + (octaveShift < 0 ? 4 : 4)}
                fontFamily="'IBM Plex Mono', monospace"
                fontSize="10.5"
                fontWeight="600"
                fontStyle="italic"
                fill="#1E4D7B"
                textAnchor="end"
              >
                {octavaText}
              </text>
              <line
                x1={Math.max(notesStartX - 2, firstNoteX - 14)}
                x2={lastNoteX + 14}
                y1={bracketY}
                y2={bracketY}
                stroke="#1E4D7B"
                strokeWidth="1.15"
                strokeDasharray="4 3"
              />
              <line
                x1={lastNoteX + 14}
                x2={lastNoteX + 14}
                y1={bracketY}
                y2={octaveShift < 0 ? bracketY + 7 : bracketY - 7}
                stroke="#1E4D7B"
                strokeWidth="1.15"
              />
            </g>
          )}

          {/* Note Rendering */}
          {displayNotes.map((note, idx) => {
            const x =
              mode === 'chord'
                ? chordBaseX + chordOffsets[idx]
                : notesStartX + idx * 58 + 20;
            const y = getYForStep(note.diatonicStep, topLineY, metrics.topLineStep);
            const isActive = activeIndex === idx || (mode === 'chord' && activeIndex === 0);
            const ledgers = getLedgerLinesForStep(
              note.diatonicStep,
              metrics.bottomLineStep,
              metrics.topLineStep
            );
            const accDisplay = displayedAccidentals[idx];
            const stemUp = note.diatonicStep < metrics.middleLineStep;
            const accX =
              mode === 'chord'
                ? chordBaseX - 17 - accidentalColumns[idx] * 13
                : x - 16;

            return (
              <g
                key={`${notes[idx].midi}-${idx}`}
                className={onNoteClick ? 'cursor-pointer' : ''}
                onClick={() => onNoteClick?.(notes[idx], idx)}
              >
                {/* Invisible wider hit target */}
                {onNoteClick && (
                  <rect
                    x={x - 20}
                    y={topLineY - 22}
                    width={40}
                    height={staffHeight + 48}
                    fill="transparent"
                  />
                )}

                {/* Ledger lines */}
                {ledgers.map((lStep) => {
                  const ly = getYForStep(lStep, topLineY, metrics.topLineStep);
                  return (
                    <line
                      key={lStep}
                      x1={x - 11}
                      x2={x + 11}
                      y1={ly}
                      y2={ly}
                      stroke="#7D8796"
                      strokeWidth="1.15"
                    />
                  );
                })}

                {/* Active soft highlight halo */}
                {isActive && (
                  <circle
                    cx={x}
                    cy={y}
                    r={11.5}
                    fill={accentColor}
                    fillOpacity={0.16}
                  />
                )}

                {/* Displayed accidental (with contextual natural restoration and column packing) */}
                {accDisplay !== null && (
                  <text
                    x={accX}
                    y={y + getAccidentalVerticalOffset(accDisplay)}
                    fontFamily="'Noto Music', 'Bravura', 'Apple Symbols', 'Segoe UI Symbol', Georgia, serif"
                    fontSize={getAccidentalFontSize(accDisplay)}
                    fill={isActive ? accentColor : '#1E242E'}
                    textAnchor="middle"
                  >
                    {accDisplay === 0 ? '♮' : accidentalToSymbol(accDisplay)}
                  </text>
                )}

                {/* Stem (for melodic notes) */}
                {mode === 'melodic' && (
                  <line
                    x1={stemUp ? x + 6.4 : x - 6.4}
                    x2={stemUp ? x + 6.4 : x - 6.4}
                    y1={y}
                    y2={stemUp ? y - 31 : y + 31}
                    stroke={isActive ? accentColor : '#1A2029'}
                    strokeWidth="1.3"
                  />
                )}

                {/* Note head */}
                <ellipse
                  cx={x}
                  cy={y}
                  rx={mode === 'chord' ? 7.6 : 7.0}
                  ry={mode === 'chord' ? 5.2 : 5.0}
                  transform={`rotate(-18 ${x} ${y})`}
                  fill={mode === 'chord' ? (isActive ? accentColor : '#FFFFFF') : isActive ? accentColor : '#14181F'}
                  stroke={isActive ? accentColor : '#14181F'}
                  strokeWidth={mode === 'chord' ? 2 : 0.8}
                />

                {/* Original sounding note label underneath */}
                {showLabels && mode === 'melodic' && (
                  <text
                    x={x}
                    y={labelY}
                    fontFamily="'Plus Jakarta Sans', sans-serif"
                    fontSize="11.5"
                    fontWeight={isActive ? '600' : '500'}
                    fill={isActive ? accentColor : '#525A66'}
                    textAnchor="middle"
                  >
                    {formatNoteName(notes[idx], notation)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      {combinedCaption && (
        <p className="mt-1.5 text-xs text-[#6E7784] text-center">{combinedCaption}</p>
      )}
    </div>
  );
}
