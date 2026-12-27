/**
 * Motor riguroso de teoría musical tonal.
 * Realiza ortografía enarmónica correcta (índices diatónicos 0..6),
 * armaduras, escalas, acordes diatónicos (tríadas y cuatríadas),
 * inversiones, conducción de voces y cadencias.
 */

export type NotationSystem = 'latin' | 'anglo';
export type AccidentalDisplay = 'auto' | 'sharps' | 'flats' | 'both';
export type Mode = 'major' | 'minor';
export type ScaleCategory = 'tonal' | 'modal' | 'pentatonic' | 'blues';
export type ScaleType =
  | 'major'
  | 'natural_minor'
  | 'harmonic_minor'
  | 'melodic_minor'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'locrian'
  | 'pentatonic_major'
  | 'pentatonic_minor'
  | 'blues_minor'
  | 'blues_major';
export type TonalFunction = 'tonic' | 'subdominant' | 'dominant';
export type ChordComplexity = 'triad' | 'seventh' | 'ninth' | 'eleventh' | 'thirteenth';
export type AlteredTension = 'b9' | '#9' | '#11' | 'b13';
export type ChordQuality =
  | 'major'
  | 'minor'
  | 'diminished'
  | 'augmented'
  | 'maj7'
  | 'min7'
  | 'dom7'
  | 'half_dim7'
  | 'dim7'
  | 'min_maj7'
  | 'aug_maj7';

export interface NoteSpell {
  letterIndex: number; // 0=C/Do, 1=D/Re, 2=E/Mi, 3=F/Fa, 4=G/Sol, 5=A/La, 6=B/Si
  accidental: number;  // -2=bb, -1=b, 0=natural, 1=#, 2=x
  pitchClass: number;  // 0..11
}

export interface SpelledNote extends NoteSpell {
  midi: number;
  octave: number;
  diatonicStep: number; // octave * 7 + letterIndex (C4 = 28)
}

export interface KeySignature {
  id: string;
  fifthPos: number; // -6..+6 (0 = C major / A minor)
  majorRoot: NoteSpell;
  minorRoot: NoteSpell;
  accidentalsCount: number; // positive for sharps, negative for flats
  accidentalType: 'sharp' | 'flat' | 'none';
  accidentalNotes: NoteSpell[];
}

export interface ScaleDegreeInfo {
  degree: number; // 1..N (or octave repeat)
  note: SpelledNote;
  romanBase: string;
  degreeName: string;
  intervalName: string;
  semitonesFromRoot: number;
  stepLabel: string; // 'S' | 'T' | '1½T' | '2T' | ''
  isCharacteristic?: boolean;
  isBlueNote?: boolean;
}

export interface ChordInfo {
  degree: number; // 1..7
  roman: string;
  romanBase: string;
  symbolLatin: string;
  symbolAnglo: string;
  quality: ChordQuality;
  qualityLabel: string;
  tonalFunction: TonalFunction;
  functionLabel: string;
  functionDescription: string;
  notes: SpelledNote[]; // ordered by chord tone (root, 3rd, 5th, [7th])
  inversion: number; // 0=fundamental, 1=1ª, 2=2ª, 3=3ª
  inversionLabel: string;
  figuredBass: string;
  bassNote: SpelledNote;
  voicedMidi: number[]; // voiced with selected inversion
}

export interface ChordToneInfo {
  role: string;      // Fundamental, 3.ª, 5.ª, 7.ª, 9.ª, 11.ª, 13.ª
  shortRole: string; // F, 3, 5, 7, 9, 11, 13
  note: SpelledNote;
  intervalLabel: string;
  semitones: number;
  isBass: boolean;
  isExtension: boolean;
}

export interface ExtendedChordInfo extends ChordInfo {
  complexity: ChordComplexity;
  tones: ChordToneInfo[];      // Ordered by chord degree (F, 3, 5, 7, 9, 11, 13)
  extensionTag: string;        // e.g. "9.ª mayor", "11.ª aum.", "13.ª menor"
  alterations: AlteredTension[];
  maxInversion: number;
  bassOptions: { inversion: number; label: string; shortLabel: string; figured: string; bassNote: SpelledNote }[];
}

export interface ProgressionStep {
  degree: number; // 1..7
  inversion?: number;
  seventh?: boolean;
  complexity?: ChordComplexity;
  label?: string;
}

export interface CadencePreset {
  id: string;
  name: string;
  mode: Mode;
  category: 'Cadencia' | 'Progresión';
  romanSummary: string;
  description: string;
  scaleType: ScaleType;
  steps: ProgressionStep[];
}

const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];
const LETTER_ANGLO = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_LATIN = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];

// Orden de aparición en la armadura
const SHARP_ORDER: NoteSpell[] = [
  { letterIndex: 3, accidental: 1, pitchClass: 6 },  // F#
  { letterIndex: 0, accidental: 1, pitchClass: 1 },  // C#
  { letterIndex: 4, accidental: 1, pitchClass: 8 },  // G#
  { letterIndex: 1, accidental: 1, pitchClass: 3 },  // D#
  { letterIndex: 5, accidental: 1, pitchClass: 10 }, // A#
  { letterIndex: 2, accidental: 1, pitchClass: 5 },  // E#
  { letterIndex: 6, accidental: 1, pitchClass: 0 },  // B#
];

const FLAT_ORDER: NoteSpell[] = [
  { letterIndex: 6, accidental: -1, pitchClass: 10 }, // Bb
  { letterIndex: 2, accidental: -1, pitchClass: 3 },  // Eb
  { letterIndex: 5, accidental: -1, pitchClass: 8 },  // Ab
  { letterIndex: 1, accidental: -1, pitchClass: 1 },  // Db
  { letterIndex: 4, accidental: -1, pitchClass: 6 },  // Gb
  { letterIndex: 0, accidental: -1, pitchClass: 11 }, // Cb
  { letterIndex: 3, accidental: -1, pitchClass: 4 },  // Fb
];

// Posiciones diatónicas en Clave de Sol para la armadura (C4 = 28)
// Líneas: E4(30), G4(32), B4(34), D5(36), F5(38)
export const TREBLE_SHARP_STEPS = [38, 35, 39, 36, 33, 37, 34]; // F5 C5 G5 D5 A4 E5 B4
export const TREBLE_FLAT_STEPS = [34, 37, 33, 36, 32, 35, 31];  // B4 E5 A4 D5 G4 C5 F4

// Posiciones diatónicas en Clave de Fa para la armadura (C4 = 28)
// Líneas: G2(18), B2(20), D3(22), F3(24), A3(26)
export const BASS_SHARP_STEPS = [24, 21, 25, 22, 19, 23, 20];   // F3 C3 G3 D3 A2 E3 B2
export const BASS_FLAT_STEPS = [20, 23, 19, 22, 18, 21, 17];    // B2 E3 A2 D3 G2 C3 F2

export const DEGREE_NAMES_MAJOR = [
  'Tónica',
  'Supertónica',
  'Mediante',
  'Subdominante',
  'Dominante',
  'Superdominante',
  'Sensible',
];

export const DEGREE_NAMES_MINOR = [
  'Tónica',
  'Supertónica',
  'Mediante',
  'Subdominante',
  'Dominante',
  'Superdominante',
  'Subtónica',
];

export const QUALITY_LABELS: Record<ChordQuality, string> = {
  major: 'Mayor',
  minor: 'Menor',
  diminished: 'Disminuido',
  augmented: 'Aumentado',
  maj7: 'Séptima mayor',
  min7: 'Séptima menor',
  dom7: 'Séptima de dominante',
  half_dim7: 'Semidisminuido',
  dim7: 'Disminuido con 7.ª dism.',
  min_maj7: 'Menor con 7.ª mayor',
  aug_maj7: 'Aumentado con 7.ª mayor',
};

export const FUNCTION_LABELS: Record<TonalFunction, string> = {
  tonic: 'Tónica',
  subdominant: 'Subdominante',
  dominant: 'Dominante',
};

export const FUNCTION_DESCRIPTIONS: Record<TonalFunction, string> = {
  tonic: 'Función de reposo y estabilidad. Establece el centro gravitatorio de la tonalidad.',
  subdominant: 'Función de preparación y apertura. Aleja la armonía de la tónica para impulsar el movimiento.',
  dominant: 'Función de máxima tensión. Contiene la sensible y tiende a resolver hacia la tónica.',
};

const INTERVAL_NAMES: Record<number, string> = {
  0: 'Unísono',
  1: '2.ª menor',
  2: '2.ª mayor',
  3: '3.ª menor',
  4: '3.ª mayor',
  5: '4.ª justa',
  6: 'Tritono',
  7: '5.ª justa',
  8: '6.ª menor',
  9: '6.ª mayor',
  10: '7.ª menor',
  11: '7.ª mayor',
  12: '8.ª justa',
};

const ROMAN_UPPER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const ROMAN_LOWER = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];

export function accidentalToSymbol(acc: number): string {
  switch (acc) {
    case -2: return '𝄫';
    case -1: return '♭';
    case 0: return '';
    case 1: return '♯';
    case 2: return '𝄪';
    default: return '';
  }
}

export function formatNoteName(note: NoteSpell, notation: NotationSystem): string {
  const base = notation === 'latin' ? LETTER_LATIN[note.letterIndex] : LETTER_ANGLO[note.letterIndex];
  return `${base}${accidentalToSymbol(note.accidental)}`;
}

export function formatPitchClassSimple(pc: number, notation: NotationSystem, preferFlats = false): string {
  const sharpLetters = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const sharpAccs = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
  const flatLetters = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
  const flatAccs = [0, -1, 0, -1, 0, 0, -1, 0, -1, 0, -1, 0];
  const mod = ((pc % 12) + 12) % 12;
  const li = preferFlats ? flatLetters[mod] : sharpLetters[mod];
  const acc = preferFlats ? flatAccs[mod] : sharpAccs[mod];
  return formatNoteName({ letterIndex: li, accidental: acc, pitchClass: mod }, notation);
}

export function getChromaticPair(
  pc: number,
  notation: NotationSystem
): { sharp: string; flat: string; isAltered: boolean; combined: string } {
  const mod = ((pc % 12) + 12) % 12;
  const sharp = formatPitchClassSimple(mod, notation, false);
  const flat = formatPitchClassSimple(mod, notation, true);
  const isAltered = sharp !== flat;
  return { sharp, flat, isAltered, combined: isAltered ? `${sharp} / ${flat}` : sharp };
}

export function formatPitchClassWithPreference(
  pc: number,
  notation: NotationSystem,
  display: AccidentalDisplay,
  autoPreferFlats = false
): string {
  const pair = getChromaticPair(pc, notation);
  if (!pair.isAltered) return pair.sharp;
  if (display === 'sharps') return pair.sharp;
  if (display === 'flats') return pair.flat;
  if (display === 'both') return pair.combined;
  return autoPreferFlats ? pair.flat : pair.sharp;
}

export function getEnharmonicCounterpart(note: NoteSpell): NoteSpell | null {
  const pc = ((note.pitchClass % 12) + 12) % 12;
  if (note.accidental === 1) {
    // Sharp -> prefer flat letter (e.g. C# -> Db, E# -> F, B# -> C)
    const flatCandidates: Record<number, NoteSpell> = {
      1: makeSpell(1, -1),  // Db
      3: makeSpell(2, -1),  // Eb
      5: makeSpell(3, 0),   // F (from E#)
      6: makeSpell(4, -1),  // Gb
      8: makeSpell(5, -1),  // Ab
      10: makeSpell(6, -1), // Bb
      0: makeSpell(0, 0),   // C (from B#)
    };
    return flatCandidates[pc] ?? null;
  }
  if (note.accidental === -1) {
    // Flat -> prefer sharp letter (e.g. Db -> C#, Fb -> E, Cb -> B)
    const sharpCandidates: Record<number, NoteSpell> = {
      1: makeSpell(0, 1),  // C#
      3: makeSpell(1, 1),  // D#
      4: makeSpell(2, 0),  // E (from Fb)
      6: makeSpell(3, 1),  // F#
      8: makeSpell(4, 1),  // G#
      10: makeSpell(5, 1), // A#
      11: makeSpell(6, 0), // B (from Cb)
    };
    return sharpCandidates[pc] ?? null;
  }
  return null;
}

export function buildChromaticScale(direction: 'asc' | 'desc', startOctave = 4): SpelledNote[] {
  const sharpLetters = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const sharpAccs = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
  const flatLetters = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
  const flatAccs = [0, -1, 0, -1, 0, 0, -1, 0, -1, 0, -1, 0];

  const notes: SpelledNote[] = [];
  if (direction === 'asc') {
    for (let i = 0; i <= 12; i++) {
      const pc = i % 12;
      const oct = startOctave + (i === 12 ? 1 : 0);
      notes.push(spellToMidi(makeSpell(sharpLetters[pc], sharpAccs[pc]), oct));
    }
  } else {
    for (let i = 12; i >= 0; i--) {
      const pc = i % 12;
      const oct = startOctave + (i === 12 ? 1 : 0);
      notes.push(spellToMidi(makeSpell(flatLetters[pc], flatAccs[pc]), oct));
    }
  }
  return notes;
}

function makeSpell(letterIndex: number, accidental: number): NoteSpell {
  const li = ((letterIndex % 7) + 7) % 7;
  const pc = ((NATURAL_PC[li] + accidental) % 12 + 12) % 12;
  return { letterIndex: li, accidental, pitchClass: pc };
}

function spellByTargetPC(letterIndex: number, targetPC: number): NoteSpell {
  const li = ((letterIndex % 7) + 7) % 7;
  const nat = NATURAL_PC[li];
  let diff = ((targetPC - nat) % 12 + 12) % 12;
  if (diff > 6) diff -= 12;
  return { letterIndex: li, accidental: diff, pitchClass: ((targetPC % 12) + 12) % 12 };
}

function spellToMidi(spell: NoteSpell, octave: number): SpelledNote {
  const midi = (octave + 1) * 12 + NATURAL_PC[spell.letterIndex] + spell.accidental;
  return {
    ...spell,
    midi,
    octave,
    diatonicStep: octave * 7 + spell.letterIndex,
  };
}

// 12 tonalidades en el círculo de quintas (de -6 a +5 o -5 a +6; incluimos las 12 enarmónicamente prácticas: Gb/F# elegimos Solb/Fa#? Usamos 12 posiciones de -6 a +6 evitando duplicar en círculo de 12: -5 a +6, con Gb como alternativa en info)
export const CIRCLE_OF_FIFTHS: KeySignature[] = [
  { id: 'C',  fifthPos: 0,  majorRoot: makeSpell(0, 0),  minorRoot: makeSpell(5, 0),  accidentalsCount: 0,  accidentalType: 'none',  accidentalNotes: [] },
  { id: 'G',  fifthPos: 1,  majorRoot: makeSpell(4, 0),  minorRoot: makeSpell(2, 0),  accidentalsCount: 1,  accidentalType: 'sharp', accidentalNotes: SHARP_ORDER.slice(0, 1) },
  { id: 'D',  fifthPos: 2,  majorRoot: makeSpell(1, 0),  minorRoot: makeSpell(6, 0),  accidentalsCount: 2,  accidentalType: 'sharp', accidentalNotes: SHARP_ORDER.slice(0, 2) },
  { id: 'A',  fifthPos: 3,  majorRoot: makeSpell(5, 0),  minorRoot: makeSpell(3, 1),  accidentalsCount: 3,  accidentalType: 'sharp', accidentalNotes: SHARP_ORDER.slice(0, 3) },
  { id: 'E',  fifthPos: 4,  majorRoot: makeSpell(2, 0),  minorRoot: makeSpell(0, 1),  accidentalsCount: 4,  accidentalType: 'sharp', accidentalNotes: SHARP_ORDER.slice(0, 4) },
  { id: 'B',  fifthPos: 5,  majorRoot: makeSpell(6, 0),  minorRoot: makeSpell(4, 1),  accidentalsCount: 5,  accidentalType: 'sharp', accidentalNotes: SHARP_ORDER.slice(0, 5) },
  { id: 'Fs', fifthPos: 6,  majorRoot: makeSpell(3, 1),  minorRoot: makeSpell(1, 1),  accidentalsCount: 6,  accidentalType: 'sharp', accidentalNotes: SHARP_ORDER.slice(0, 6) },
  { id: 'Db', fifthPos: -5, majorRoot: makeSpell(1, -1), minorRoot: makeSpell(6, -1), accidentalsCount: -5, accidentalType: 'flat',  accidentalNotes: FLAT_ORDER.slice(0, 5) },
  { id: 'Ab', fifthPos: -4, majorRoot: makeSpell(5, -1), minorRoot: makeSpell(3, 0),  accidentalsCount: -4, accidentalType: 'flat',  accidentalNotes: FLAT_ORDER.slice(0, 4) },
  { id: 'Eb', fifthPos: -3, majorRoot: makeSpell(2, -1), minorRoot: makeSpell(0, 0),  accidentalsCount: -3, accidentalType: 'flat',  accidentalNotes: FLAT_ORDER.slice(0, 3) },
  { id: 'Bb', fifthPos: -2, majorRoot: makeSpell(6, -1), minorRoot: makeSpell(4, 0),  accidentalsCount: -2, accidentalType: 'flat',  accidentalNotes: FLAT_ORDER.slice(0, 2) },
  { id: 'F',  fifthPos: -1, majorRoot: makeSpell(3, 0),  minorRoot: makeSpell(1, 0),  accidentalsCount: -1, accidentalType: 'flat',  accidentalNotes: FLAT_ORDER.slice(0, 1) },
];

// Equivalentes enarmónicos clásicos (completan las 15 armaduras tonales: 7♭ a 7♯)
export const ENHARMONIC_KEYS: Record<'Gb' | 'Cs' | 'Cb', KeySignature> = {
  Gb: { id: 'Gb', fifthPos: -6, majorRoot: makeSpell(4, -1), minorRoot: makeSpell(2, -1), accidentalsCount: -6, accidentalType: 'flat',  accidentalNotes: FLAT_ORDER.slice(0, 6) },
  Cs: { id: 'Cs', fifthPos: 7,  majorRoot: makeSpell(0, 1),  minorRoot: makeSpell(5, 1),  accidentalsCount: 7,  accidentalType: 'sharp', accidentalNotes: SHARP_ORDER.slice(0, 7) },
  Cb: { id: 'Cb', fifthPos: -7, majorRoot: makeSpell(0, -1), minorRoot: makeSpell(5, -1), accidentalsCount: -7, accidentalType: 'flat',  accidentalNotes: FLAT_ORDER.slice(0, 7) },
};

export const ALL_KEY_SIGNATURES: KeySignature[] = [
  CIRCLE_OF_FIFTHS[0],  // C  (0)
  CIRCLE_OF_FIFTHS[1],  // G  (1♯)
  CIRCLE_OF_FIFTHS[2],  // D  (2♯)
  CIRCLE_OF_FIFTHS[3],  // A  (3♯)
  CIRCLE_OF_FIFTHS[4],  // E  (4♯)
  CIRCLE_OF_FIFTHS[5],  // B  (5♯)
  ENHARMONIC_KEYS.Cb,   // Cb (7♭)
  CIRCLE_OF_FIFTHS[6],  // F♯ (6♯)
  ENHARMONIC_KEYS.Gb,   // Gb (6♭)
  ENHARMONIC_KEYS.Cs,   // C♯ (7♯)
  CIRCLE_OF_FIFTHS[7],  // Db (5♭)
  CIRCLE_OF_FIFTHS[8],  // Ab (4♭)
  CIRCLE_OF_FIFTHS[9],  // Eb (3♭)
  CIRCLE_OF_FIFTHS[10], // Bb (2♭)
  CIRCLE_OF_FIFTHS[11], // F  (1♭)
];

const ENHARMONIC_KEY_PAIRS: Record<string, string> = {
  Fs: 'Gb',
  Gb: 'Fs',
  Db: 'Cs',
  Cs: 'Db',
  B: 'Cb',
  Cb: 'B',
};

export function findKeySignatureById(id: string): KeySignature | undefined {
  return ALL_KEY_SIGNATURES.find((k) => k.id === id);
}

export function getEnharmonicKeyCounterpart(keySig: KeySignature): KeySignature | null {
  const pairId = ENHARMONIC_KEY_PAIRS[keySig.id];
  return pairId ? findKeySignatureById(pairId) ?? null : null;
}

export function getKeySignatureCountLabel(keySig: KeySignature): string {
  const c = keySig.accidentalsCount;
  if (c === 0) return '0';
  return c > 0 ? `${c}♯` : `${Math.abs(c)}♭`;
}

export function getCircleKeys(accidentalDisplay: AccidentalDisplay): KeySignature[] {
  return CIRCLE_OF_FIFTHS.map((ks) => {
    if (accidentalDisplay === 'flats') {
      if (ks.id === 'B') return ENHARMONIC_KEYS.Cb;
      if (ks.id === 'Fs') return ENHARMONIC_KEYS.Gb;
    } else if (accidentalDisplay === 'sharps') {
      if (ks.id === 'Db') return ENHARMONIC_KEYS.Cs;
    }
    return ks;
  });
}

export function resolveKeyForAccidentalDisplay(
  keySig: KeySignature,
  accidentalDisplay: AccidentalDisplay
): KeySignature {
  if (accidentalDisplay === 'flats') {
    if (keySig.id === 'B') return ENHARMONIC_KEYS.Cb;
    if (keySig.id === 'Fs') return ENHARMONIC_KEYS.Gb;
    if (keySig.id === 'Cs') return CIRCLE_OF_FIFTHS[7]; // Db
  } else if (accidentalDisplay === 'sharps') {
    if (keySig.id === 'Cb') return CIRCLE_OF_FIFTHS[5]; // B
    if (keySig.id === 'Gb') return CIRCLE_OF_FIFTHS[6]; // Fs
    if (keySig.id === 'Db') return ENHARMONIC_KEYS.Cs;
  }
  return keySig;
}

export interface ScalePatternMeta {
  label: string;
  shortLabel: string;
  category: ScaleCategory;
  modeBase: Mode;
  semitones: number[];
  letterOffsets: number[];
  degreeLabels: string[];
  formulaLabel: string;
  characteristicIndex?: number;
  blueNoteIndex?: number;
  description: string;
}

export const SCALE_PATTERNS: Record<ScaleType, ScalePatternMeta> = {
  major: {
    label: 'Mayor Natural (Jónica)',
    shortLabel: 'Mayor / Jónica',
    category: 'tonal',
    modeBase: 'major',
    semitones: [0, 2, 4, 5, 7, 9, 11],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degreeLabels: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'],
    formulaLabel: '1 – 2 – 3 – 4 – 5 – 6 – 7',
    description: 'Estructura jónica con semitonos entre los grados III–IV y VII–VIII. Define el eje de tensión sensible → tónica.',
  },
  natural_minor: {
    label: 'Menor Natural (Eólica)',
    shortLabel: 'Menor / Eólica',
    category: 'tonal',
    modeBase: 'minor',
    semitones: [0, 2, 3, 5, 7, 8, 10],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degreeLabels: ['i', 'ii°', '♭III', 'iv', 'v', '♭VI', '♭VII'],
    formulaLabel: '1 – 2 – ♭3 – 4 – 5 – ♭6 – ♭7',
    description: 'Comparte las mismas alteraciones que su relativa mayor. El VII grado es subtónica (a un tono de la tónica).',
  },
  harmonic_minor: {
    label: 'Menor Armónica',
    shortLabel: 'Menor armónica',
    category: 'tonal',
    modeBase: 'minor',
    semitones: [0, 2, 3, 5, 7, 8, 11],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degreeLabels: ['i', 'ii°', '♭III+', 'iv', 'V', '♭VI', 'vii°'],
    formulaLabel: '1 – 2 – ♭3 – 4 – 5 – ♭6 – 7',
    characteristicIndex: 6,
    description: 'Asciende el VII grado para crear una sensible real y un acorde de dominante mayor (V / V⁷). Produce una 2.ª aumentada (VI–VII).',
  },
  melodic_minor: {
    label: 'Menor Melódica (ascendente)',
    shortLabel: 'Menor melódica',
    category: 'tonal',
    modeBase: 'minor',
    semitones: [0, 2, 3, 5, 7, 9, 11],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degreeLabels: ['i', 'ii', '♭III+', 'IV', 'V', 'vi°', 'vii°'],
    formulaLabel: '1 – 2 – ♭3 – 4 – 5 – 6 – 7',
    characteristicIndex: 5,
    description: 'Asciende VI y VII para suavizar el salto melódico hacia la tónica. Al descender suele volver a la forma natural.',
  },
  // ---- Escalas Modales (modos griegos) ----
  dorian: {
    label: 'Modo Dórico',
    shortLabel: 'Dórico',
    category: 'modal',
    modeBase: 'minor',
    semitones: [0, 2, 3, 5, 7, 9, 10],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degreeLabels: ['1', '2', '♭3', '4', '5', '6', '♭7'],
    formulaLabel: '1 – 2 – ♭3 – 4 – 5 – 6 – ♭7',
    characteristicIndex: 5,
    description: 'Modo menor con 6.ª mayor característica. Sonoridad luminosa y equilibrada, fundamental en el jazz modal, el folk y la música antigua.',
  },
  phrygian: {
    label: 'Modo Frigio',
    shortLabel: 'Frigio',
    category: 'modal',
    modeBase: 'minor',
    semitones: [0, 1, 3, 5, 7, 8, 10],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degreeLabels: ['1', '♭2', '♭3', '4', '5', '♭6', '♭7'],
    formulaLabel: '1 – ♭2 – ♭3 – 4 – 5 – ♭6 – ♭7',
    characteristicIndex: 1,
    description: 'Modo menor distinguido por su 2.ª menor descendente hacia la tónica. Evoca un carácter oscuro e hispánico (base de la cadencia andaluza).',
  },
  lydian: {
    label: 'Modo Lidio',
    shortLabel: 'Lidio',
    category: 'modal',
    modeBase: 'major',
    semitones: [0, 2, 4, 6, 7, 9, 11],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degreeLabels: ['1', '2', '3', '♯4', '5', '6', '7'],
    formulaLabel: '1 – 2 – 3 – ♯4 – 5 – 6 – 7',
    characteristicIndex: 3,
    description: 'Modo mayor con 4.ª aumentada (♯4). Produce un color brillante, abierto y flotante, muy frecuente en bandas sonoras y armonía contemporánea.',
  },
  mixolydian: {
    label: 'Modo Mixolidio',
    shortLabel: 'Mixolidio',
    category: 'modal',
    modeBase: 'major',
    semitones: [0, 2, 4, 5, 7, 9, 10],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degreeLabels: ['1', '2', '3', '4', '5', '6', '♭7'],
    formulaLabel: '1 – 2 – 3 – 4 – 5 – 6 – ♭7',
    characteristicIndex: 6,
    description: 'Modo mayor con 7.ª menor (♭7) en lugar de sensible. Escala natural del acorde dominante (V⁷), esencial en rock, blues y música celta.',
  },
  locrian: {
    label: 'Modo Locrio',
    shortLabel: 'Locrio',
    category: 'modal',
    modeBase: 'minor',
    semitones: [0, 1, 3, 5, 6, 8, 10],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degreeLabels: ['1', '♭2', '♭3', '4', '♭5', '♭6', '♭7'],
    formulaLabel: '1 – ♭2 – ♭3 – 4 – ♭5 – ♭6 – ♭7',
    characteristicIndex: 4,
    description: 'El modo más inestable de la escala diatónica debido a su 5.ª disminuida (♭5) y 2.ª menor. Asociado al acorde semidisminuido (ø7).',
  },
  // ---- Escalas Pentatónicas ----
  pentatonic_major: {
    label: 'Pentatónica Mayor',
    shortLabel: 'Pent. mayor',
    category: 'pentatonic',
    modeBase: 'major',
    semitones: [0, 2, 4, 7, 9],
    letterOffsets: [0, 1, 2, 4, 5],
    degreeLabels: ['1', '2', '3', '5', '6'],
    formulaLabel: '1 – 2 – 3 – 5 – 6',
    description: 'Cinco notas obtenidas al suprimir el IV y el VII grado de la escala mayor. Elimina los semitonos y garantiza consonancia melódica inmediata.',
  },
  pentatonic_minor: {
    label: 'Pentatónica Menor',
    shortLabel: 'Pent. menor',
    category: 'pentatonic',
    modeBase: 'minor',
    semitones: [0, 3, 5, 7, 10],
    letterOffsets: [0, 2, 3, 4, 6],
    degreeLabels: ['1', '♭3', '4', '5', '♭7'],
    formulaLabel: '1 – ♭3 – 4 – 5 – ♭7',
    description: 'Cinco notas derivadas de la menor natural sin II ni VI grado. Columna vertebral de la improvisación en blues, rock y pop.',
  },
  // ---- Escalas Blues ----
  blues_minor: {
    label: 'Escala Blues Menor',
    shortLabel: 'Blues menor',
    category: 'blues',
    modeBase: 'minor',
    semitones: [0, 3, 5, 6, 7, 10],
    letterOffsets: [0, 2, 3, 3, 4, 6],
    degreeLabels: ['1', '♭3', '4', '♯4/♭5', '5', '♭7'],
    formulaLabel: '1 – ♭3 – 4 – ♯4(♭5) – 5 – ♭7',
    blueNoteIndex: 3,
    description: 'Pentatónica menor enriquecida con la «blue note» (♯4 / ♭5), un cromatismo expresivo que crea tensión entre la cuarta y la quinta.',
  },
  blues_major: {
    label: 'Escala Blues Mayor',
    shortLabel: 'Blues mayor',
    category: 'blues',
    modeBase: 'major',
    semitones: [0, 2, 3, 4, 7, 9],
    letterOffsets: [0, 1, 2, 2, 4, 5],
    degreeLabels: ['1', '2', '♭3', '3', '5', '6'],
    formulaLabel: '1 – 2 – ♭3 – 3 – 5 – 6',
    blueNoteIndex: 2,
    description: 'Pentatónica mayor a la que se añade la «blue note» (♭3) como apoyatura cromática hacia la 3.ª mayor. Muy usada en gospel, jazz y country.',
  },
};

export function getDiatonicChordScale(scaleType: ScaleType): ScaleType {
  const meta = SCALE_PATTERNS[scaleType];
  if (meta.semitones.length === 7) return scaleType;
  return meta.modeBase === 'major' ? 'major' : 'natural_minor';
}

export function getActiveRoot(keySig: KeySignature, mode: Mode): NoteSpell {
  return mode === 'major' ? keySig.majorRoot : keySig.minorRoot;
}

export function getKeyLabel(keySig: KeySignature, mode: Mode, notation: NotationSystem): string {
  const root = getActiveRoot(keySig, mode);
  return `${formatNoteName(root, notation)} ${mode === 'major' ? 'mayor' : 'menor'}`;
}

export function getKeySignatureDescription(keySig: KeySignature, notation: NotationSystem): string {
  if (keySig.accidentalType === 'none') {
    return 'Sin alteraciones en la armadura';
  }
  const n = Math.abs(keySig.accidentalsCount);
  const typeWord = keySig.accidentalType === 'sharp' ? (n === 1 ? 'sostenido' : 'sostenidos') : (n === 1 ? 'bemol' : 'bemoles');
  const list = keySig.accidentalNotes.map((a) => formatNoteName(a, notation)).join(', ');
  return `${n} ${typeWord}: ${list}`;
}

function semitonesToStepLabel(diff: number): string {
  if (diff === 1) return 'S';
  if (diff === 2) return 'T';
  if (diff === 3) return '1½T';
  if (diff === 4) return '2T';
  return `${diff} st`;
}

export function buildScale(keySig: KeySignature, scaleType: ScaleType, startOctave = 4): ScaleDegreeInfo[] {
  const meta = SCALE_PATTERNS[scaleType];
  const mode: Mode = meta.modeBase;
  const root = getActiveRoot(keySig, mode);
  const pattern = meta.semitones;
  const len = pattern.length;
  const degrees: ScaleDegreeInfo[] = [];

  for (let i = 0; i <= len; i++) {
    const isOctave = i === len;
    const semis = isOctave ? 12 : pattern[i];
    const targetPC = (root.pitchClass + semis) % 12;
    const letterOffset = isOctave ? 7 : meta.letterOffsets[i];
    const letterIdx = (root.letterIndex + letterOffset) % 7;
    const spell = spellByTargetPC(letterIdx, targetPC);
    const noteOctave = startOctave + Math.floor((root.letterIndex + letterOffset) / 7);
    const note = spellToMidi(spell, noteOctave);

    let stepLabel = '';
    if (!isOctave) {
      const nextSemis = i === len - 1 ? 12 : pattern[i + 1];
      stepLabel = semitonesToStepLabel(nextSemis - semis);
    }

    const baseNames =
      len === 7
        ? mode === 'major' && scaleType === 'major'
          ? DEGREE_NAMES_MAJOR
          : scaleType === 'natural_minor'
            ? DEGREE_NAMES_MINOR
            : [
                'Tónica',
                semis === 1 ? '2.ª menor' : 'Supertónica',
                semis === 3 ? '3.ª menor' : 'Mediante',
                semis === 6 ? '4.ª aum.' : 'Subdominante',
                semis === 6 ? '5.ª dism.' : 'Dominante',
                semis === 8 ? '6.ª menor' : 'Superdominante',
                semis === 11 ? 'Sensible' : 'Subtónica',
              ]
        : [];

    const degName = isOctave
      ? 'Tónica (8.ª)'
      : meta.blueNoteIndex === i
        ? 'Blue note'
        : meta.characteristicIndex === i
          ? 'Nota característica'
          : len === 7
            ? baseNames[meta.letterOffsets[i]] ?? meta.degreeLabels[i]
            : INTERVAL_NAMES[semis] ?? meta.degreeLabels[i];

    degrees.push({
      degree: isOctave ? len + 1 : i + 1,
      note,
      romanBase: isOctave ? meta.degreeLabels[0] : meta.degreeLabels[i],
      degreeName: degName,
      intervalName: INTERVAL_NAMES[semis] || `${semis} st`,
      semitonesFromRoot: semis,
      stepLabel,
      isCharacteristic: meta.characteristicIndex === i,
      isBlueNote: meta.blueNoteIndex === i,
    });
  }

  return degrees;
}

function detectChordQuality(notes: SpelledNote[], includeSeventh: boolean): ChordQuality {
  const rootMidi = notes[0].midi;
  const third = (notes[1].midi - rootMidi + 120) % 12;
  const fifth = (notes[2].midi - rootMidi + 120) % 12;

  if (!includeSeventh || notes.length < 4) {
    if (third === 4 && fifth === 7) return 'major';
    if (third === 3 && fifth === 7) return 'minor';
    if (third === 3 && fifth === 6) return 'diminished';
    if (third === 4 && fifth === 8) return 'augmented';
    return 'major';
  }

  const seventh = (notes[3].midi - rootMidi + 120) % 12;
  if (third === 4 && fifth === 7 && seventh === 11) return 'maj7';
  if (third === 4 && fifth === 7 && seventh === 10) return 'dom7';
  if (third === 3 && fifth === 7 && seventh === 10) return 'min7';
  if (third === 3 && fifth === 6 && seventh === 10) return 'half_dim7';
  if (third === 3 && fifth === 6 && seventh === 9) return 'dim7';
  if (third === 3 && fifth === 7 && seventh === 11) return 'min_maj7';
  if (third === 4 && fifth === 8 && seventh === 11) return 'aug_maj7';
  return 'dom7';
}

function getRomanNumeral(degree: number, quality: ChordQuality, inversion: number): string {
  const idx = degree - 1;
  const isUpper = quality === 'major' || quality === 'augmented' || quality === 'maj7' || quality === 'dom7' || quality === 'aug_maj7';
  let base = isUpper ? ROMAN_UPPER[idx] : ROMAN_LOWER[idx];

  let qualGlyph = '';
  switch (quality) {
    case 'diminished': qualGlyph = '°'; break;
    case 'augmented': qualGlyph = '+'; break;
    case 'half_dim7': qualGlyph = 'ø'; break;
    case 'dim7': qualGlyph = '°'; break;
    case 'maj7': qualGlyph = 'Δ'; break;
    case 'min_maj7': qualGlyph = 'Δ'; break;
    case 'aug_maj7': qualGlyph = '+Δ'; break;
    default: qualGlyph = '';
  }

  const isSeventh = quality !== 'major' && quality !== 'minor' && quality !== 'diminished' && quality !== 'augmented';
  let invGlyph = '';
  if (!isSeventh) {
    if (inversion === 1) invGlyph = '⁶';
    if (inversion === 2) invGlyph = '⁶₄';
  } else {
    if (inversion === 0) invGlyph = '⁷';
    if (inversion === 1) invGlyph = '⁶₅';
    if (inversion === 2) invGlyph = '⁴₃';
    if (inversion === 3) invGlyph = '⁴₂';
  }

  return `${base}${qualGlyph}${invGlyph}`;
}

function getChordSymbol(root: NoteSpell, bass: NoteSpell, quality: ChordQuality, inversion: number, notation: NotationSystem): string {
  const r = formatNoteName(root, notation);
  let suffix = '';
  switch (quality) {
    case 'major': suffix = ''; break;
    case 'minor': suffix = 'm'; break;
    case 'diminished': suffix = '°'; break;
    case 'augmented': suffix = '+'; break;
    case 'maj7': suffix = 'maj7'; break;
    case 'min7': suffix = 'm7'; break;
    case 'dom7': suffix = '7'; break;
    case 'half_dim7': suffix = 'm7♭5'; break;
    case 'dim7': suffix = '°7'; break;
    case 'min_maj7': suffix = 'm(maj7)'; break;
    case 'aug_maj7': suffix = '+maj7'; break;
  }
  const slash = inversion > 0 ? `/${formatNoteName(bass, notation)}` : '';
  return `${r}${suffix}${slash}`;
}

export function getTonalFunction(degree: number, mode: Mode): TonalFunction {
  if (degree === 1 || degree === 6) return 'tonic';
  if (degree === 3) return mode === 'major' ? 'tonic' : 'tonic';
  if (degree === 2 || degree === 4) return 'subdominant';
  return 'dominant'; // 5, 7
}

export function buildDiatonicChord(
  keySig: KeySignature,
  scaleType: ScaleType,
  degree: number,
  includeSeventh = false,
  inversion = 0,
  startOctave = 4
): ChordInfo {
  const scale = buildScale(keySig, scaleType, startOctave).slice(0, 7);
  const mode: Mode = scaleType === 'major' ? 'major' : 'minor';
  const count = includeSeventh ? 4 : 3;
  const maxInv = count - 1;
  const safeInv = Math.max(0, Math.min(inversion, maxInv));

  const notes: SpelledNote[] = [];
  for (let k = 0; k < count; k++) {
    const rawIdx = (degree - 1) + k * 2;
    const degInfo = scale[rawIdx % 7];
    const octaveBump = Math.floor(rawIdx / 7);
    const note = spellToMidi(degInfo.note, degInfo.note.octave + octaveBump);
    // Guarantee strictly ascending pitch order
    if (notes.length > 0 && note.midi <= notes[notes.length - 1].midi) {
      notes.push(spellToMidi(degInfo.note, note.octave + 1));
    } else {
      notes.push(note);
    }
  }

  // Apply inversion to get voiced representation
  const invertedNotes: SpelledNote[] = notes.map((n, idx) =>
    idx < safeInv ? spellToMidi(n, n.octave + 1) : n
  ).sort((a, b) => a.midi - b.midi);

  // Pull down by an octave if top note flies too high on staff
  const shouldDrop = invertedNotes[invertedNotes.length - 1].midi > 79; // > G5
  const finalVoiced = shouldDrop
    ? invertedNotes.map((n) => spellToMidi(n, n.octave - 1))
    : invertedNotes;

  const quality = detectChordQuality(notes, includeSeventh);
  const tonalFunction = getTonalFunction(degree, mode);
  const bassNote = finalVoiced[0];

  const invLabelsTriad = ['Estado fundamental', '1.ª inversión', '2.ª inversión'];
  const invLabelsSeventh = ['Estado fundamental', '1.ª inversión', '2.ª inversión', '3.ª inversión'];
  const figuredTriad = ['5/3', '6', '6/4'];
  const figuredSeventh = ['7', '6/5', '4/3', '4/2'];

  const isSeventh = includeSeventh;
  const inversionLabel = (isSeventh ? invLabelsSeventh : invLabelsTriad)[safeInv];
  const figuredBass = (isSeventh ? figuredSeventh : figuredTriad)[safeInv];

  return {
    degree,
    roman: getRomanNumeral(degree, quality, safeInv),
    romanBase: getRomanNumeral(degree, quality, 0),
    symbolLatin: getChordSymbol(notes[0], bassNote, quality, safeInv, 'latin'),
    symbolAnglo: getChordSymbol(notes[0], bassNote, quality, safeInv, 'anglo'),
    quality,
    qualityLabel: QUALITY_LABELS[quality],
    tonalFunction,
    functionLabel: FUNCTION_LABELS[tonalFunction],
    functionDescription: FUNCTION_DESCRIPTIONS[tonalFunction],
    notes: finalVoiced,
    inversion: safeInv,
    inversionLabel,
    figuredBass,
    bassNote,
    voicedMidi: finalVoiced.map((n) => n.midi),
  };
}

export function buildAllDiatonicChords(
  keySig: KeySignature,
  scaleType: ScaleType,
  includeSeventh = false
): ChordInfo[] {
  return [1, 2, 3, 4, 5, 6, 7].map((deg) =>
    buildDiatonicChord(keySig, scaleType, deg, includeSeventh, 0, 4)
  );
}

const COMPLEXITY_COUNT: Record<ChordComplexity, number> = {
  triad: 3,
  seventh: 4,
  ninth: 5,
  eleventh: 6,
  thirteenth: 7,
};

const TONE_ROLES = ['Fundamental', '3.ª', '5.ª', '7.ª', '9.ª', '11.ª', '13.ª'];
const TONE_SHORT = ['F', '3', '5', '7', '9', '11', '13'];

function getCompoundIntervalLabel(index: number, semitonesMod: number): string {
  // index: 0=root, 1=3rd, 2=5th, 3=7th, 4=9th, 5=11th, 6=13th
  switch (index) {
    case 0: return 'Unísono (F)';
    case 1: return semitonesMod === 3 ? '3.ª menor' : semitonesMod === 4 ? '3.ª mayor' : `${semitonesMod} st`;
    case 2: return semitonesMod === 6 ? '5.ª disminuida' : semitonesMod === 7 ? '5.ª justa' : '5.ª aumentada';
    case 3: return semitonesMod === 9 ? '7.ª disminuida' : semitonesMod === 10 ? '7.ª menor' : '7.ª mayor';
    case 4: return semitonesMod === 1 ? '9.ª menor (♭9)' : semitonesMod === 2 ? '9.ª mayor (9)' : '9.ª aum. (♯9)';
    case 5: return semitonesMod === 5 ? '11.ª justa (11)' : semitonesMod === 6 ? '11.ª aum. (♯11)' : '11.ª dism.';
    case 6: return semitonesMod === 8 ? '13.ª menor (♭13)' : semitonesMod === 9 ? '13.ª mayor (13)' : '13.ª aum.';
    default: return `${semitonesMod} st`;
  }
}

function getExtendedChordSuffix(
  quality: ChordQuality,
  complexity: ChordComplexity,
  tones: ChordToneInfo[],
  alterations: AlteredTension[]
): { symbolSuffix: string; romanExt: string } {
  const baseQual =
    quality === 'major' || quality === 'maj7'
      ? 'maj'
      : quality === 'minor' || quality === 'min7' || quality === 'min_maj7'
        ? 'min'
        : quality === 'half_dim7' || quality === 'diminished'
          ? 'halfdim'
          : quality === 'dim7'
            ? 'dim7'
            : quality === 'augmented' || quality === 'aug_maj7'
              ? 'aug'
              : 'dom';

  if (complexity === 'triad') {
    const map: Record<string, string> = {
      maj: '',
      min: 'm',
      halfdim: '°',
      dim7: '°',
      aug: '+',
      dom: '',
    };
    return { symbolSuffix: map[baseQual] ?? '', romanExt: '' };
  }

  const ninth = tones[4]?.semitones ?? null;
  const eleventh = tones[5]?.semitones ?? null;
  const thirteenth = tones[6]?.semitones ?? null;

  const altTags: string[] = [];
  if (ninth === 1 && !alterations.includes('b9')) altTags.push('♭9');
  if (ninth === 3 && !alterations.includes('#9')) altTags.push('♯9');
  if (eleventh === 6 && !alterations.includes('#11')) altTags.push('♯11');
  if (thirteenth === 8 && !alterations.includes('b13')) altTags.push('♭13');
  if (alterations.includes('b9')) altTags.push('♭9');
  if (alterations.includes('#9')) altTags.push('♯9');
  if (alterations.includes('#11')) altTags.push('♯11');
  if (alterations.includes('b13')) altTags.push('♭13');

  let num = '7';
  if (complexity === 'ninth') num = '9';
  if (complexity === 'eleventh') num = '11';
  if (complexity === 'thirteenth') num = '13';

  // Keep clean primary symbol when altered extensions replace the diatonic one
  const hasNaturalExt =
    (complexity === 'ninth' && ninth === 2) ||
    (complexity === 'eleventh' && eleventh === 5) ||
    (complexity === 'thirteenth' && thirteenth === 9);

  const mainNum = complexity === 'seventh' ? '7' : hasNaturalExt ? num : '7';
  const extra = altTags.length > 0 ? `(${altTags.join(',')})` : '';

  let suffix = '';
  switch (baseQual) {
    case 'maj': suffix = `maj${mainNum}${extra}`; break;
    case 'min': suffix = quality === 'min_maj7' ? `m(maj${mainNum})${extra}` : `m${mainNum}${extra}`; break;
    case 'dom': suffix = `${mainNum}${extra}`; break;
    case 'halfdim': suffix = `m${mainNum}♭5${extra}`; break;
    case 'dim7': suffix = `°${mainNum}${extra}`; break;
    case 'aug': suffix = `+maj${mainNum}${extra}`; break;
  }

  const romanExt = mainNum === '7' ? '⁷' : mainNum === '9' ? '⁹' : mainNum === '11' ? '¹¹' : '¹³';
  return { symbolSuffix: suffix, romanExt };
}

export function buildExtendedChord(
  keySig: KeySignature,
  scaleType: ScaleType,
  degree: number,
  complexity: ChordComplexity = 'triad',
  inversion = 0,
  alterations: AlteredTension[] = [],
  startOctave = 4
): ExtendedChordInfo {
  const scale = buildScale(keySig, scaleType, startOctave).slice(0, 7);
  const mode: Mode = scaleType === 'major' ? 'major' : 'minor';
  const count = COMPLEXITY_COUNT[complexity];
  const maxInversion = count - 1;
  const safeInv = Math.max(0, Math.min(inversion, maxInversion));

  // Build chord tones strictly ascending by stacked diatonic thirds
  const rawNotes: SpelledNote[] = [];
  for (let k = 0; k < count; k++) {
    const rawIdx = (degree - 1) + k * 2;
    const degInfo = scale[rawIdx % 7];
    const octaveBump = Math.floor(rawIdx / 7);
    let note = spellToMidi(degInfo.note, degInfo.note.octave + octaveBump);
    while (rawNotes.length > 0 && note.midi <= rawNotes[rawNotes.length - 1].midi) {
      note = spellToMidi(degInfo.note, note.octave + 1);
    }

    // Apply optional chromatic tension alterations (b9, #9, #11, b13)
    if (k === 4 && alterations.includes('b9')) {
      const targetPC = (rawNotes[0].pitchClass + 1) % 12;
      note = spellToMidi(spellByTargetPC(note.letterIndex, targetPC), note.octave);
    } else if (k === 4 && alterations.includes('#9')) {
      const targetPC = (rawNotes[0].pitchClass + 3) % 12;
      note = spellToMidi(spellByTargetPC(note.letterIndex, targetPC), note.octave);
    } else if (k === 5 && alterations.includes('#11')) {
      const targetPC = (rawNotes[0].pitchClass + 6) % 12;
      note = spellToMidi(spellByTargetPC(note.letterIndex, targetPC), note.octave);
    } else if (k === 6 && alterations.includes('b13')) {
      const targetPC = (rawNotes[0].pitchClass + 8) % 12;
      note = spellToMidi(spellByTargetPC(note.letterIndex, targetPC), note.octave);
    }

    rawNotes.push(note);
  }

  const root = rawNotes[0];
  const quality = detectChordQuality(rawNotes, count >= 4);
  const tonalFunction = getTonalFunction(degree, mode);

  // Voicing with chosen inversion: place bass tone clearly beneath upper voices
  const bassRaw = rawNotes[safeInv];
  let bassPlaced = spellToMidi(bassRaw, safeInv === 0 ? Math.min(4, bassRaw.octave) : 3);
  while (bassPlaced.midi > 59) bassPlaced = spellToMidi(bassPlaced, bassPlaced.octave - 1);
  while (bassPlaced.midi < 48) bassPlaced = spellToMidi(bassPlaced, bassPlaced.octave + 1);

  const upperNotes: SpelledNote[] = rawNotes
    .filter((_, idx) => idx !== safeInv)
    .map((n, i) => {
      // Keep upper voices compactly above the bass in C4..C6
      let targetOct = n.octave;
      let candidate = spellToMidi(n, targetOct);
      while (candidate.midi <= bassPlaced.midi + 2) {
        targetOct++;
        candidate = spellToMidi(n, targetOct);
      }
      // Pull excessively high extensions down by an octave if they remain above the bass
      if (i > 2 && candidate.midi > 84 && candidate.midi - 12 > bassPlaced.midi + 3) {
        candidate = spellToMidi(n, targetOct - 1);
      }
      return candidate;
    })
    .sort((a, b) => a.midi - b.midi);

  // Ensure strictly non-overlapping voicing preserving stacked thirds in root position
  const voicedNotes: SpelledNote[] = safeInv === 0
    ? (() => {
        // Drop the entire root-position chord uniformly by 1 octave only if the top extension exceeds C6,
        // preserving exact ascending third order and note-to-tone alignment.
        const highest = rawNotes[rawNotes.length - 1].midi;
        const rootDrop = highest > 84 && rawNotes[0].midi >= 55 ? 1 : 0;
        return rootDrop > 0 ? rawNotes.map((n) => spellToMidi(n, n.octave - rootDrop)) : rawNotes;
      })()
    : [bassPlaced, ...upperNotes];

  const bassNote = voicedNotes[0];

  const tones: ChordToneInfo[] = rawNotes.map((n, idx) => {
    const semiMod = ((n.pitchClass - root.pitchClass) % 12 + 12) % 12;
    return {
      role: TONE_ROLES[idx] ?? `Grado ${idx + 1}`,
      shortRole: TONE_SHORT[idx] ?? `${idx + 1}`,
      note: n,
      intervalLabel: getCompoundIntervalLabel(idx, semiMod),
      semitones: semiMod,
      isBass: idx === safeInv,
      isExtension: idx >= 4,
    };
  });

  // Figured bass / inversion labels for every inversion 0..6
  const invLong = [
    'Fundamental',
    '1.ª inversión',
    '2.ª inversión',
    '3.ª inversión',
    '4.ª inversión',
    '5.ª inversión',
    '6.ª inversión',
  ];
  const invShort = ['Fund.', '1.ª', '2.ª', '3.ª', '4.ª', '5.ª', '6.ª'];
  const figuredTriad = ['5/3', '6', '6/4'];
  const figuredSeventh = ['7', '6/5', '4/3', '4/2'];

  const bassOptions = rawNotes.map((n, idx) => ({
    inversion: idx,
    label: idx === 0 ? 'Estado fundamental' : `${idx}.ª inversión (${TONE_SHORT[idx]} en bajo)`,
    shortLabel: idx === 0 ? 'Fund.' : `${invShort[idx]} (${TONE_SHORT[idx]})`,
    figured:
      complexity === 'triad'
        ? figuredTriad[idx] ?? `/${TONE_SHORT[idx]}`
        : complexity === 'seventh'
          ? figuredSeventh[idx] ?? `/${TONE_SHORT[idx]}`
          : idx === 0
            ? complexity === 'ninth' ? '9' : complexity === 'eleventh' ? '11' : '13'
            : `${TONE_SHORT[idx]} baja`,
    bassNote: n,
  }));

  const { symbolSuffix, romanExt } = getExtendedChordSuffix(quality, complexity, tones, alterations);
  const slashLat = safeInv > 0 ? `/${formatNoteName(bassRaw, 'latin')}` : '';
  const slashAng = safeInv > 0 ? `/${formatNoteName(bassRaw, 'anglo')}` : '';

  const isUpper =
    quality === 'major' ||
    quality === 'augmented' ||
    quality === 'maj7' ||
    quality === 'dom7' ||
    quality === 'aug_maj7';
  const rBase = isUpper ? ROMAN_UPPER[degree - 1] : ROMAN_LOWER[degree - 1];
  const qGlyph =
    quality === 'diminished' || quality === 'dim7'
      ? '°'
      : quality === 'half_dim7'
        ? 'ø'
        : quality === 'augmented'
          ? '+'
          : quality === 'maj7'
            ? 'Δ'
            : '';

  const invSup =
    complexity === 'triad'
      ? safeInv === 1 ? '⁶' : safeInv === 2 ? '⁶₄' : ''
      : complexity === 'seventh'
        ? safeInv === 0 ? '⁷' : safeInv === 1 ? '⁶₅' : safeInv === 2 ? '⁴₃' : '⁴₂'
        : safeInv === 0
          ? romanExt
          : `${romanExt}/${TONE_SHORT[safeInv]}`;

  const extensionTag =
    complexity === 'triad'
      ? 'Tríada diatónica'
      : complexity === 'seventh'
        ? tones[3]?.intervalLabel ?? '7.ª'
        : complexity === 'ninth'
          ? tones[4]?.intervalLabel ?? '9.ª'
          : complexity === 'eleventh'
            ? tones[5]?.intervalLabel ?? '11.ª'
            : tones[6]?.intervalLabel ?? '13.ª';

  return {
    degree,
    roman: `${rBase}${qGlyph}${invSup}`,
    romanBase: `${rBase}${qGlyph}${romanExt}`,
    symbolLatin: `${formatNoteName(root, 'latin')}${symbolSuffix}${slashLat}`,
    symbolAnglo: `${formatNoteName(root, 'anglo')}${symbolSuffix}${slashAng}`,
    quality,
    qualityLabel: QUALITY_LABELS[quality],
    tonalFunction,
    functionLabel: FUNCTION_LABELS[tonalFunction],
    functionDescription: FUNCTION_DESCRIPTIONS[tonalFunction],
    notes: voicedNotes,
    inversion: safeInv,
    inversionLabel: invLong[safeInv] ?? `${safeInv}.ª inversión`,
    figuredBass: bassOptions[safeInv]?.figured ?? '5/3',
    bassNote,
    voicedMidi: voicedNotes.map((n) => n.midi),
    complexity,
    tones,
    extensionTag,
    alterations,
    maxInversion,
    bassOptions,
  };
}

export function buildAllExtendedChords(
  keySig: KeySignature,
  scaleType: ScaleType,
  complexity: ChordComplexity = 'triad',
  inversion = 0
): ExtendedChordInfo[] {
  return [1, 2, 3, 4, 5, 6, 7].map((deg) =>
    buildExtendedChord(keySig, scaleType, deg, complexity, inversion, [], 4)
  );
}

/**
 * Conducción de voces a 4 partes (bajo + 3 voces superiores)
 * minimizando el desplazamiento entre acordes consecutivos.
 */
export function voiceLeadProgression(chords: ChordInfo[]): number[][] {
  const result: number[][] = [];
  let prevUpper: number[] | null = null;

  for (const chord of chords) {
    // Bajo en octava cómoda (C2..B3 -> MIDI 43..60)
    let bass = chord.bassNote.midi;
    while (bass > 55) bass -= 12;
    while (bass < 41) bass += 12;

    const pcs = chord.notes.map((n) => n.pitchClass);
    const upperTargetPCs = chord.notes.length === 4
      ? pcs.filter((pc) => pc !== chord.bassNote.pitchClass).slice(0, 3)
      : [pcs[0], pcs[1], pcs[2]];

    // Ensure 3 unique upper pitches if available
    while (upperTargetPCs.length < 3) {
      upperTargetPCs.push(pcs[0]);
    }

    // Generate candidate voicings in C4..G5 (MIDI 57..79)
    let bestVoicing: number[] = [];
    let bestScore = Infinity;

    const anchor = prevUpper ?? [60, 64, 67];

    // Pick closest octave placement for each upper voice pitch class
    const permute = (arr: number[]): number[][] => {
      if (arr.length <= 1) return [arr];
      const out: number[][] = [];
      for (let i = 0; i < arr.length; i++) {
        const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
        for (const p of permute(rest)) out.push([arr[i], ...p]);
      }
      return out;
    };

    const perms = permute(upperTargetPCs);
    for (const perm of perms) {
      const candidate: number[] = [];
      let valid = true;
      for (let v = 0; v < 3; v++) {
        const pc = perm[v];
        const target = anchor[v];
        let bestNote = -1;
        let bestDist = Infinity;
        for (let oct = 3; oct <= 5; oct++) {
          const m = (oct + 1) * 12 + pc;
          if (m >= 55 && m <= 79 && m > bass + 3) {
            const d = Math.abs(m - target);
            if (d < bestDist) {
              bestDist = d;
              bestNote = m;
            }
          }
        }
        if (bestNote === -1) { valid = false; break; }
        candidate.push(bestNote);
      }
      if (!valid) continue;
      // Avoid crossing voices
      if (candidate[0] >= candidate[1] || candidate[1] >= candidate[2]) continue;
      const spacing = (candidate[1] - candidate[0]) + (candidate[2] - candidate[1]);
      if (candidate[2] - candidate[1] > 12 || candidate[1] - candidate[0] > 12) continue;

      const movement = prevUpper
        ? Math.abs(candidate[0] - prevUpper[0]) +
          Math.abs(candidate[1] - prevUpper[1]) +
          Math.abs(candidate[2] - prevUpper[2])
        : Math.abs(candidate[1] - 64) + spacing * 0.2;

      if (movement < bestScore) {
        bestScore = movement;
        bestVoicing = candidate;
      }
    }

    if (bestVoicing.length === 0) {
      bestVoicing = chord.notes.slice(0, 3).map((n) => n.midi);
    }

    prevUpper = bestVoicing;
    result.push([bass, ...bestVoicing]);
  }

  return result;
}

export const CADENCE_PRESETS: CadencePreset[] = [
  {
    id: 'authentic',
    name: 'Cadencia Auténtica Perfecta',
    mode: 'major',
    category: 'Cadencia',
    romanSummary: 'I – IV – V⁷ – I',
    description: 'Cierre conclusivo por excelencia. La sensible del V⁷ resuelve hacia la tónica y la séptima desciende por grado conjunto.',
    scaleType: 'major',
    steps: [
      { degree: 1, inversion: 0 },
      { degree: 4, inversion: 0 },
      { degree: 5, inversion: 0, seventh: true },
      { degree: 1, inversion: 0 },
    ],
  },
  {
    id: 'plagal',
    name: 'Cadencia Plagal',
    mode: 'major',
    category: 'Cadencia',
    romanSummary: 'I – IV – I',
    description: 'Resolución serena desde la subdominante a la tónica, sin la tensión de la sensible. Tradicionalmente asociada al «Amén».',
    scaleType: 'major',
    steps: [
      { degree: 1, inversion: 0 },
      { degree: 4, inversion: 0 },
      { degree: 1, inversion: 0 },
    ],
  },
  {
    id: 'half',
    name: 'Semicadencia en la Dominante',
    mode: 'major',
    category: 'Cadencia',
    romanSummary: 'I – vi – ii⁶ – V',
    description: 'Reposo suspensivo sobre el V grado que genera expectativa y pide continuación hacia la frase siguiente.',
    scaleType: 'major',
    steps: [
      { degree: 1, inversion: 0 },
      { degree: 6, inversion: 0 },
      { degree: 2, inversion: 1 },
      { degree: 5, inversion: 0 },
    ],
  },
  {
    id: 'deceptive',
    name: 'Cadencia Rota (Engañosa)',
    mode: 'major',
    category: 'Cadencia',
    romanSummary: 'I – ii – V⁷ – vi',
    description: 'El oído anticipa la tónica tras el V⁷, pero resuelve hacia la relativa menor (vi), prolongando la frase.',
    scaleType: 'major',
    steps: [
      { degree: 1, inversion: 0 },
      { degree: 2, inversion: 0 },
      { degree: 5, inversion: 0, seventh: true },
      { degree: 6, inversion: 0 },
    ],
  },
  {
    id: 'functional-cycle',
    name: 'Ciclo Funcional Completo',
    mode: 'major',
    category: 'Progresión',
    romanSummary: 'I – vi – ii⁷ – V⁷ – I',
    description: 'Recorre las tres funciones tonales en orden natural: Tónica → Subdominante → Dominante → Tónica.',
    scaleType: 'major',
    steps: [
      { degree: 1, inversion: 0 },
      { degree: 6, inversion: 0 },
      { degree: 2, inversion: 0, seventh: true },
      { degree: 5, inversion: 0, seventh: true },
      { degree: 1, inversion: 0 },
    ],
  },
  {
    id: 'fifth-sequence',
    name: 'Secuencia de Quintas Descendentes',
    mode: 'major',
    category: 'Progresión',
    romanSummary: 'I – IV – vii° – iii – vi – ii – V⁷ – I',
    description: 'Progresión barroca donde cada fundamental desciende una quinta diatónica respecto de la anterior.',
    scaleType: 'major',
    steps: [
      { degree: 1 },
      { degree: 4 },
      { degree: 7 },
      { degree: 3 },
      { degree: 6 },
      { degree: 2 },
      { degree: 5, seventh: true },
      { degree: 1 },
    ],
  },
  {
    id: 'minor-authentic',
    name: 'Cadencia Auténtica Menor',
    mode: 'minor',
    category: 'Cadencia',
    romanSummary: 'i – iv – V⁷ – i',
    description: 'Emplea la menor armónica para dotar al V grado de una sensible real que impulse la resolución sobre i.',
    scaleType: 'harmonic_minor',
    steps: [
      { degree: 1, inversion: 0 },
      { degree: 4, inversion: 0 },
      { degree: 5, inversion: 0, seventh: true },
      { degree: 1, inversion: 0 },
    ],
  },
  {
    id: 'andalusian',
    name: 'Cadencia Andaluza',
    mode: 'minor',
    category: 'Progresión',
    romanSummary: 'i – VII – VI – V',
    description: 'Descenso por grado conjunto del bajo desde la tónica menor hasta la dominante mayor.',
    scaleType: 'natural_minor',
    steps: [
      { degree: 1 },
      { degree: 7 },
      { degree: 6 },
      { degree: 5 },
    ],
  },
];

// ---- Helpers para ejercicios auditivos y de lectura ----

export interface IntervalDef {
  semitones: number;
  name: string;
  shortName: string;
  reference: string;
}

export const PRACTICE_INTERVALS: IntervalDef[] = [
  { semitones: 1, name: '2.ª menor', shortName: '2m', reference: 'Tensión inmediata de medio tono' },
  { semitones: 2, name: '2.ª mayor', shortName: '2M', reference: 'Un tono entero entre grados vecinos' },
  { semitones: 3, name: '3.ª menor', shortName: '3m', reference: 'Carácter recogido, base del acorde menor' },
  { semitones: 4, name: '3.ª mayor', shortName: '3M', reference: 'Base luminosa del acorde mayor' },
  { semitones: 5, name: '4.ª justa', shortName: '4J', reference: 'Consonancia abierta ascendente' },
  { semitones: 6, name: 'Tritono (4.ª aum.)', shortName: 'TT', reference: 'Tensión simétrica de tres tonos' },
  { semitones: 7, name: '5.ª justa', shortName: '5J', reference: 'Pilar acústico de la armonía tonal' },
  { semitones: 8, name: '6.ª menor', shortName: '6m', reference: 'Expresiva, inversión de la 3.ª mayor' },
  { semitones: 9, name: '6.ª mayor', shortName: '6M', reference: 'Amplia y cálida, inversión de la 3.ª menor' },
  { semitones: 10, name: '7.ª menor', shortName: '7m', reference: 'Intervalo característico del acorde V⁷' },
  { semitones: 11, name: '7.ª mayor', shortName: '7M', reference: 'Próxima a la octava, gran luminosidad' },
  { semitones: 12, name: '8.ª justa', shortName: '8J', reference: 'Identidad de altura al doble de frecuencia' },
];

export const PRACTICE_CHORD_TYPES = [
  { id: 'major', name: 'Mayor', intervals: [0, 4, 7], detail: '3.ª mayor + 5.ª justa' },
  { id: 'minor', name: 'Menor', intervals: [0, 3, 7], detail: '3.ª menor + 5.ª justa' },
  { id: 'diminished', name: 'Disminuido', intervals: [0, 3, 6], detail: '3.ª menor + 5.ª disminuida' },
  { id: 'augmented', name: 'Aumentado', intervals: [0, 4, 8], detail: '3.ª mayor + 5.ª aumentada' },
  { id: 'dom7', name: 'Séptima de dominante (7)', intervals: [0, 4, 7, 10], detail: 'Tríada mayor + 7.ª menor' },
  { id: 'maj7', name: 'Séptima mayor (maj7)', intervals: [0, 4, 7, 11], detail: 'Tríada mayor + 7.ª mayor' },
] as const;

export function getMidiNoteName(midi: number, notation: NotationSystem, preferFlats = false): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${formatPitchClassSimple(pc, notation, preferFlats)}${octave}`;
}

export function getRelativeModeInfo(keySig: KeySignature, mode: Mode, notation: NotationSystem): { label: string; targetMode: Mode } {
  if (mode === 'major') {
    return {
      label: `${formatNoteName(keySig.minorRoot, notation)} menor`,
      targetMode: 'minor',
    };
  }
  return {
    label: `${formatNoteName(keySig.majorRoot, notation)} mayor`,
    targetMode: 'major',
  };
}

// ---- Definiciones precisas para Cuestionarios (Intervalos, Tríadas y Séptimas) ----

export interface QuizIntervalDef {
  id: string;
  semitones: number;
  letterSpan: number; // 0=unison, 1=2nd, 2=3rd, ..., 7=8th
  name: string;
  shortName: string;
  explanation: string;
}

export const QUIZ_INTERVALS: QuizIntervalDef[] = [
  { id: 'm2', semitones: 1, letterSpan: 1, name: '2.ª menor', shortName: '2m', explanation: 'Distancia de 1 semitono diatónico entre dos notas consecutivas.' },
  { id: 'M2', semitones: 2, letterSpan: 1, name: '2.ª mayor', shortName: '2M', explanation: 'Distancia de 2 semitonos (un tono entero) entre dos grados vecinos.' },
  { id: 'm3', semitones: 3, letterSpan: 2, name: '3.ª menor', shortName: '3m', explanation: 'Tercera de 3 semitonos; base expresiva del acorde menor y disminuido.' },
  { id: 'M3', semitones: 4, letterSpan: 2, name: '3.ª mayor', shortName: '3M', explanation: 'Tercera de 4 semitonos; base luminosa del acorde mayor y aumentado.' },
  { id: 'P4', semitones: 5, letterSpan: 3, name: '4.ª justa', shortName: '4J', explanation: 'Consonancia perfecta de 5 semitonos (inversión de la 5.ª justa).' },
  { id: 'A4', semitones: 6, letterSpan: 3, name: '4.ª aumentada (Tritono)', shortName: '4+', explanation: 'Tres tonos enteros (6 semitonos); máxima tensión armónica simétrica.' },
  { id: 'P5', semitones: 7, letterSpan: 4, name: '5.ª justa', shortName: '5J', explanation: 'Consonancia perfecta de 7 semitonos; pilar estructural de la tonalidad.' },
  { id: 'm6', semitones: 8, letterSpan: 5, name: '6.ª menor', shortName: '6m', explanation: 'Ocho semitonos; inversión directa de la 3.ª mayor.' },
  { id: 'M6', semitones: 9, letterSpan: 5, name: '6.ª mayor', shortName: '6M', explanation: 'Nueve semitonos; inversión directa de la 3.ª menor.' },
  { id: 'm7', semitones: 10, letterSpan: 6, name: '7.ª menor', shortName: '7m', explanation: 'Diez semitonos; define el color tenso de los acordes de dominante (V⁷).' },
  { id: 'M7', semitones: 11, letterSpan: 6, name: '7.ª mayor', shortName: '7M', explanation: 'Once semitonos; a un semitono de la octava, habitual en acordes maj7.' },
  { id: 'P8', semitones: 12, letterSpan: 7, name: '8.ª justa', shortName: '8J', explanation: 'Doce semitonos; la misma clase de altura en el registro superior.' },
];

export interface QuizChordDef {
  id: string;
  name: string;
  shortSymbol: string;
  group: 'triad' | 'seventh';
  intervals: { letterSpan: number; semitones: number }[];
  formula: string;
  explanation: string;
}

export const QUIZ_TRIADS: QuizChordDef[] = [
  {
    id: 'triad_major',
    name: 'Tríada mayor',
    shortSymbol: 'M',
    group: 'triad',
    intervals: [
      { letterSpan: 0, semitones: 0 },
      { letterSpan: 2, semitones: 4 },
      { letterSpan: 4, semitones: 7 },
    ],
    formula: '3.ª M + 3.ª m (5.ª J)',
    explanation: 'Estable y luminosa. Se construye superponiendo una 3.ª mayor y una 3.ª menor.',
  },
  {
    id: 'triad_minor',
    name: 'Tríada menor',
    shortSymbol: 'm',
    group: 'triad',
    intervals: [
      { letterSpan: 0, semitones: 0 },
      { letterSpan: 2, semitones: 3 },
      { letterSpan: 4, semitones: 7 },
    ],
    formula: '3.ª m + 3.ª M (5.ª J)',
    explanation: 'Consonante pero recogida. Invierte el orden de las terceras respecto a la tríada mayor.',
  },
  {
    id: 'triad_dim',
    name: 'Tríada disminuida',
    shortSymbol: '°',
    group: 'triad',
    intervals: [
      { letterSpan: 0, semitones: 0 },
      { letterSpan: 2, semitones: 3 },
      { letterSpan: 4, semitones: 6 },
    ],
    formula: '3.ª m + 3.ª m (5.ª dism.)',
    explanation: 'Tensa e inestable debido al tritono entre su fundamental y su quinta disminuida.',
  },
  {
    id: 'triad_aug',
    name: 'Tríada aumentada',
    shortSymbol: '+',
    group: 'triad',
    intervals: [
      { letterSpan: 0, semitones: 0 },
      { letterSpan: 2, semitones: 4 },
      { letterSpan: 4, semitones: 8 },
    ],
    formula: '3.ª M + 3.ª M (5.ª aum.)',
    explanation: 'Simétrica y expansiva; divide la octava en tres terceras mayores iguales.',
  },
];

export const QUIZ_SEVENTHS: QuizChordDef[] = [
  {
    id: 'sev_maj7',
    name: 'Séptima mayor',
    shortSymbol: 'maj7',
    group: 'seventh',
    intervals: [
      { letterSpan: 0, semitones: 0 },
      { letterSpan: 2, semitones: 4 },
      { letterSpan: 4, semitones: 7 },
      { letterSpan: 6, semitones: 11 },
    ],
    formula: 'Tríada mayor + 7.ª M',
    explanation: 'Abierta y sofisticada. Aparece de forma diatónica en los grados I y IV del modo mayor.',
  },
  {
    id: 'sev_dom7',
    name: 'Séptima de dominante',
    shortSymbol: '7',
    group: 'seventh',
    intervals: [
      { letterSpan: 0, semitones: 0 },
      { letterSpan: 2, semitones: 4 },
      { letterSpan: 4, semitones: 7 },
      { letterSpan: 6, semitones: 10 },
    ],
    formula: 'Tríada mayor + 7.ª m',
    explanation: 'Motor de la armonía tonal. Contiene el tritono entre su 3.ª (sensible) y su 7.ª.',
  },
  {
    id: 'sev_min7',
    name: 'Séptima menor',
    shortSymbol: 'm7',
    group: 'seventh',
    intervals: [
      { letterSpan: 0, semitones: 0 },
      { letterSpan: 2, semitones: 3 },
      { letterSpan: 4, semitones: 7 },
      { letterSpan: 6, semitones: 10 },
    ],
    formula: 'Tríada menor + 7.ª m',
    explanation: 'Suave y equilibrada. Se forma diatónicamente sobre ii, iii y vi en modo mayor.',
  },
  {
    id: 'sev_halfdim',
    name: 'Semidisminuido',
    shortSymbol: 'ø7',
    group: 'seventh',
    intervals: [
      { letterSpan: 0, semitones: 0 },
      { letterSpan: 2, semitones: 3 },
      { letterSpan: 4, semitones: 6 },
      { letterSpan: 6, semitones: 10 },
    ],
    formula: 'Tríada dism. + 7.ª m',
    explanation: 'Propio del vii°⁷ en mayor y del ii°⁷ en menor. Combina 5.ª disminuida con 7.ª menor.',
  },
  {
    id: 'sev_dim7',
    name: 'Disminuido con 7.ª dism.',
    shortSymbol: '°7',
    group: 'seventh',
    intervals: [
      { letterSpan: 0, semitones: 0 },
      { letterSpan: 2, semitones: 3 },
      { letterSpan: 4, semitones: 6 },
      { letterSpan: 6, semitones: 9 },
    ],
    formula: 'Tríada dism. + 7.ª dism.',
    explanation: 'Totalmente simétrico (tres terceras menores). Característico del vii°⁷ de la menor armónica.',
  },
];

// Fundamentales cromáticas completas (naturales, sostenidos y bemoles)
const CLEAN_QUIZ_ROOTS: { letterIndex: number; accidental: number; octave: number }[] = [
  { letterIndex: 0, accidental: 0, octave: 4 },  // C4
  { letterIndex: 0, accidental: 1, octave: 4 },  // C#4
  { letterIndex: 1, accidental: -1, octave: 4 }, // Db4
  { letterIndex: 1, accidental: 0, octave: 4 },  // D4
  { letterIndex: 1, accidental: 1, octave: 4 },  // D#4
  { letterIndex: 2, accidental: -1, octave: 4 }, // Eb4
  { letterIndex: 2, accidental: 0, octave: 4 },  // E4
  { letterIndex: 3, accidental: 0, octave: 4 },  // F4
  { letterIndex: 3, accidental: 1, octave: 4 },  // F#4
  { letterIndex: 4, accidental: -1, octave: 4 }, // Gb4
  { letterIndex: 4, accidental: 0, octave: 4 },  // G4
  { letterIndex: 4, accidental: 1, octave: 4 },  // G#4
  { letterIndex: 5, accidental: -1, octave: 4 }, // Ab4
  { letterIndex: 5, accidental: 0, octave: 4 },  // A4
  { letterIndex: 5, accidental: 1, octave: 4 },  // A#4
  { letterIndex: 6, accidental: -1, octave: 4 }, // Bb4
  { letterIndex: 6, accidental: 0, octave: 4 },  // B4
];

export function spellExactInterval(root: { letterIndex: number; accidental: number; octave: number }, interval: QuizIntervalDef): [SpelledNote, SpelledNote] {
  const rootSpell = makeSpell(root.letterIndex, root.accidental);
  const rootNote = spellToMidi(rootSpell, root.octave);

  const targetLetter = (root.letterIndex + interval.letterSpan) % 7;
  const targetOct = root.octave + Math.floor((root.letterIndex + interval.letterSpan) / 7);
  const targetPC = (rootSpell.pitchClass + interval.semitones) % 12;
  const targetSpell = spellByTargetPC(targetLetter, targetPC);
  const targetNote = spellToMidi(targetSpell, targetOct);

  return [rootNote, targetNote];
}

export function spellExactChord(root: { letterIndex: number; accidental: number; octave: number }, chordDef: QuizChordDef): SpelledNote[] {
  const rootSpell = makeSpell(root.letterIndex, root.accidental);
  return chordDef.intervals.map(({ letterSpan, semitones }) => {
    const targetLetter = (root.letterIndex + letterSpan) % 7;
    const targetOct = root.octave + Math.floor((root.letterIndex + letterSpan) / 7);
    const targetPC = (rootSpell.pitchClass + semitones) % 12;
    const targetSpell = spellByTargetPC(targetLetter, targetPC);
    return spellToMidi(targetSpell, targetOct);
  });
}

export function pickCleanQuizRoot(
  accidentalFilter: AccidentalDisplay = 'both',
  excludeLetter?: number
): { letterIndex: number; accidental: number; octave: number } {
  const pool = CLEAN_QUIZ_ROOTS.filter((r) => {
    if (r.letterIndex === excludeLetter) return false;
    if (accidentalFilter === 'sharps') return r.accidental >= 0;
    if (accidentalFilter === 'flats') return r.accidental <= 0;
    return true;
  });
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return chosen ?? CLEAN_QUIZ_ROOTS[0];
}

export function pickSafeQuizInterval(
  interval: QuizIntervalDef,
  accidentalFilter: AccidentalDisplay = 'both'
): [SpelledNote, SpelledNote] {
  const candidates = CLEAN_QUIZ_ROOTS.filter((r) => {
    if (accidentalFilter === 'sharps' && r.accidental < 0) return false;
    if (accidentalFilter === 'flats' && r.accidental > 0) return false;
    const pair = spellExactInterval(r, interval);
    return pair.every((n) => Math.abs(n.accidental) <= 1);
  });
  const fallback = CLEAN_QUIZ_ROOTS.filter((r) => r.accidental === 0);
  const pool = candidates.length > 0 ? candidates : fallback;
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? CLEAN_QUIZ_ROOTS[0];
  return spellExactInterval(chosen, interval);
}

export function pickSafeQuizChord(
  chordDef: QuizChordDef,
  accidentalFilter: AccidentalDisplay = 'both'
): SpelledNote[] {
  const candidates = CLEAN_QUIZ_ROOTS.filter((r) => {
    if (accidentalFilter === 'sharps' && r.accidental < 0) return false;
    if (accidentalFilter === 'flats' && r.accidental > 0) return false;
    const notes = spellExactChord(r, chordDef);
    return notes.every((n) => Math.abs(n.accidental) <= 1);
  });
  const fallback = CLEAN_QUIZ_ROOTS.filter((r) => r.accidental === 0);
  const pool = candidates.length > 0 ? candidates : fallback;
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? CLEAN_QUIZ_ROOTS[0];
  return spellExactChord(chosen, chordDef);
}

