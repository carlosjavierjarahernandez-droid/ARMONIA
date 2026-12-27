/**
 * Catálogo riguroso de intervalos musicales simples y compuestos,
 * consonancia/disonancia, inversiones complementarias (regla del 9)
 * y ortografía enarmónica exacta.
 */

import { SpelledNote } from './musicEngine';

export type IntervalConsonance = 'perfect' | 'imperfect' | 'dissonance';

export interface IntervalStudyDef {
  id: string;
  semitones: number;
  letterSpan: number; // 0=1ª, 1=2ª, 2=3ª, ..., 7=8ª, 8=9ª, ...
  name: string;
  shortName: string;
  isCompound: boolean;
  consonance: IntervalConsonance;
  consonanceLabel: string;
  tonesText: string;
  inversionId?: string; // simple intervals only
  inversionRule?: string;
  description: string;
  musicalRole: string;
}

export const SIMPLE_INTERVALS: IntervalStudyDef[] = [
  {
    id: 'P1',
    semitones: 0,
    letterSpan: 0,
    name: 'Unísono justo',
    shortName: '1J',
    isCompound: false,
    consonance: 'perfect',
    consonanceLabel: 'Consonancia perfecta',
    tonesText: '0 tonos',
    inversionId: 'P8',
    inversionRule: '1 + 8 = 9 · justa ↔ justa',
    description: 'Dos sonidos de exactamente la misma altura y frecuencia.',
    musicalRole: 'Punto de máxima estabilidad y fusión acústica.',
  },
  {
    id: 'm2',
    semitones: 1,
    letterSpan: 1,
    name: '2.ª menor',
    shortName: '2m',
    isCompound: false,
    consonance: 'dissonance',
    consonanceLabel: 'Disonancia fuerte',
    tonesText: '½ tono',
    inversionId: 'M7',
    inversionRule: '2 + 7 = 9 · menor ↔ mayor',
    description: 'La distancia mínima en el sistema temperado (un semitono diatónico).',
    musicalRole: 'Motor de atracción melódica (sensible → tónica, mi → fa, si → do).',
  },
  {
    id: 'M2',
    semitones: 2,
    letterSpan: 1,
    name: '2.ª mayor',
    shortName: '2M',
    isCompound: false,
    consonance: 'dissonance',
    consonanceLabel: 'Disonancia suave',
    tonesText: '1 tono',
    inversionId: 'm7',
    inversionRule: '2 + 7 = 9 · mayor ↔ menor',
    description: 'Un tono entero entre dos grados vecinos de la escala diatónica.',
    musicalRole: 'Paso melódico natural y tensión de novena o retardo.',
  },
  {
    id: 'm3',
    semitones: 3,
    letterSpan: 2,
    name: '3.ª menor',
    shortName: '3m',
    isCompound: false,
    consonance: 'imperfect',
    consonanceLabel: 'Consonancia imperfecta',
    tonesText: '1½ tonos',
    inversionId: 'M6',
    inversionRule: '3 + 6 = 9 · menor ↔ mayor',
    description: 'Tercera recogida y expresiva que define el modo menor.',
    musicalRole: 'Base de las tríadas menores y disminuidas.',
  },
  {
    id: 'M3',
    semitones: 4,
    letterSpan: 2,
    name: '3.ª mayor',
    shortName: '3M',
    isCompound: false,
    consonance: 'imperfect',
    consonanceLabel: 'Consonancia imperfecta',
    tonesText: '2 tonos',
    inversionId: 'm6',
    inversionRule: '3 + 6 = 9 · mayor ↔ menor',
    description: 'Tercera abierta y luminosa que define el modo mayor.',
    musicalRole: 'Base de las tríadas mayores y aumentadas.',
  },
  {
    id: 'P4',
    semitones: 5,
    letterSpan: 3,
    name: '4.ª justa',
    shortName: '4J',
    isCompound: false,
    consonance: 'perfect',
    consonanceLabel: 'Consonancia perfecta*',
    tonesText: '2½ tonos',
    inversionId: 'P5',
    inversionRule: '4 + 5 = 9 · justa ↔ justa',
    description: 'Consonancia perfecta melódica; en contrapunto estricto funciona como disonancia cuando aparece contra el bajo.',
    musicalRole: 'Relación entre subdominante y tónica; característica de los acordes en segunda inversión (⁶₄).',
  },
  {
    id: 'A4',
    semitones: 6,
    letterSpan: 3,
    name: '4.ª aumentada (Tritono)',
    shortName: '4+',
    isCompound: false,
    consonance: 'dissonance',
    consonanceLabel: 'Disonancia (tritono)',
    tonesText: '3 tonos',
    inversionId: 'd5',
    inversionRule: '4 + 5 = 9 · aumentada ↔ disminuida',
    description: 'Divide la octava exactamente en dos partes iguales. Tiende a expandirse hacia una 6.ª.',
    musicalRole: 'Corazón tenso del acorde de séptima de dominante (V⁷) y de las sextas aumentadas.',
  },
  {
    id: 'd5',
    semitones: 6,
    letterSpan: 4,
    name: '5.ª disminuida (Tritono)',
    shortName: '5°',
    isCompound: false,
    consonance: 'dissonance',
    consonanceLabel: 'Disonancia (tritono)',
    tonesText: '3 tonos',
    inversionId: 'A4',
    inversionRule: '5 + 4 = 9 · disminuida ↔ aumentada',
    description: 'Enarmónica de la 4.ª aumentada, pero escrita con cinco grados. Tiende a contraerse hacia una 3.ª.',
    musicalRole: 'Forma el acorde disminuido (vii°) y el semidisminuido (viiø⁷).',
  },
  {
    id: 'P5',
    semitones: 7,
    letterSpan: 4,
    name: '5.ª justa',
    shortName: '5J',
    isCompound: false,
    consonance: 'perfect',
    consonanceLabel: 'Consonancia perfecta',
    tonesText: '3½ tonos',
    inversionId: 'P4',
    inversionRule: '5 + 4 = 9 · justa ↔ justa',
    description: 'Después de la octava, la consonancia más estable de la serie armónica.',
    musicalRole: 'Eje fundamental del círculo de quintas y de la relación dominante → tónica.',
  },
  {
    id: 'm6',
    semitones: 8,
    letterSpan: 5,
    name: '6.ª menor',
    shortName: '6m',
    isCompound: false,
    consonance: 'imperfect',
    consonanceLabel: 'Consonancia imperfecta',
    tonesText: '4 tonos',
    inversionId: 'M3',
    inversionRule: '6 + 3 = 9 · menor ↔ mayor',
    description: 'Intervalo amplio y expresivo; inversión directa de la 3.ª mayor.',
    musicalRole: 'Característica en primeras inversiones mayores (I⁶) y líneas melódicas líricas.',
  },
  {
    id: 'M6',
    semitones: 9,
    letterSpan: 5,
    name: '6.ª mayor',
    shortName: '6M',
    isCompound: false,
    consonance: 'imperfect',
    consonanceLabel: 'Consonancia imperfecta',
    tonesText: '4½ tonos',
    inversionId: 'm3',
    inversionRule: '6 + 3 = 9 · mayor ↔ menor',
    description: 'Intervalo cálido y cantabile; inversión directa de la 3.ª menor.',
    musicalRole: 'Frecuente en armonizaciones de sexta y acordes de sexta añadida.',
  },
  {
    id: 'm7',
    semitones: 10,
    letterSpan: 6,
    name: '7.ª menor',
    shortName: '7m',
    isCompound: false,
    consonance: 'dissonance',
    consonanceLabel: 'Disonancia suave',
    tonesText: '5 tonos',
    inversionId: 'M2',
    inversionRule: '7 + 2 = 9 · menor ↔ mayor',
    description: 'Tensión característica de los acordes de dominante (V⁷) y menores con séptima (m7).',
    musicalRole: 'En la dominante resuelve habitualmente por semitono o tono descendente.',
  },
  {
    id: 'M7',
    semitones: 11,
    letterSpan: 6,
    name: '7.ª mayor',
    shortName: '7M',
    isCompound: false,
    consonance: 'dissonance',
    consonanceLabel: 'Disonancia fuerte',
    tonesText: '5½ tonos',
    inversionId: 'm2',
    inversionRule: '7 + 2 = 9 · mayor ↔ menor',
    description: 'A un solo semitono de la octava; aporta luminosidad y tensión refinada.',
    musicalRole: 'Define la sonoridad de los acordes maj7 (Imaj7 y IVmaj7).',
  },
  {
    id: 'P8',
    semitones: 12,
    letterSpan: 7,
    name: '8.ª justa',
    shortName: '8J',
    isCompound: false,
    consonance: 'perfect',
    consonanceLabel: 'Consonancia perfecta',
    tonesText: '6 tonos',
    inversionId: 'P1',
    inversionRule: '8 + 1 = 9 · justa ↔ justa',
    description: 'Misma clase de altura al doble de frecuencia fundamental.',
    musicalRole: 'Marco de referencia para todas las escalas y registros armónicos.',
  },
];

export const COMPOUND_INTERVALS: IntervalStudyDef[] = [
  {
    id: 'm9',
    semitones: 13,
    letterSpan: 8,
    name: '9.ª menor (♭9)',
    shortName: '9m',
    isCompound: true,
    consonance: 'dissonance',
    consonanceLabel: 'Disonancia fuerte',
    tonesText: '6½ tonos',
    description: 'Equivalente compuesto de la 2.ª menor una octava arriba.',
    musicalRole: 'Tensión dramática típica del acorde V7(♭9) en modo menor.',
  },
  {
    id: 'M9',
    semitones: 14,
    letterSpan: 8,
    name: '9.ª mayor (9)',
    shortName: '9M',
    isCompound: true,
    consonance: 'dissonance',
    consonanceLabel: 'Disonancia suave',
    tonesText: '7 tonos',
    description: 'Equivalente compuesto de la 2.ª mayor; color abierto y expresivo.',
    musicalRole: 'Extensión habitual en acordes maj9, m9 y 9 de dominante.',
  },
  {
    id: 'm10',
    semitones: 15,
    letterSpan: 9,
    name: '10.ª menor',
    shortName: '10m',
    isCompound: true,
    consonance: 'imperfect',
    consonanceLabel: 'Consonancia imperfecta',
    tonesText: '7½ tonos',
    description: 'Tercera menor ampliada en una octava.',
    musicalRole: 'Muy empleada en disposiciones abiertas de acordes menores.',
  },
  {
    id: 'M10',
    semitones: 16,
    letterSpan: 9,
    name: '10.ª mayor',
    shortName: '10M',
    isCompound: true,
    consonance: 'imperfect',
    consonanceLabel: 'Consonancia imperfecta',
    tonesText: '8 tonos',
    description: 'Tercera mayor ampliada en una octava.',
    musicalRole: 'Sonoridad plena y equilibrada entre bajo y soprano.',
  },
  {
    id: 'P11',
    semitones: 17,
    letterSpan: 10,
    name: '11.ª justa',
    shortName: '11J',
    isCompound: true,
    consonance: 'perfect',
    consonanceLabel: 'Extensión diatónica',
    tonesText: '8½ tonos',
    description: 'Cuarta justa una octava arriba.',
    musicalRole: 'Color característico en acordes m11 y voicings suspendidos.',
  },
  {
    id: 'A11',
    semitones: 18,
    letterSpan: 10,
    name: '11.ª aumentada (♯11)',
    shortName: '11+',
    isCompound: true,
    consonance: 'dissonance',
    consonanceLabel: 'Tensión lidia',
    tonesText: '9 tonos',
    description: 'Tritono ampliado en una octava; evita choque con la 3.ª mayor.',
    musicalRole: 'Tensión predilecta en acordes maj7(♯11) y dominantes lidias.',
  },
  {
    id: 'm13',
    semitones: 20,
    letterSpan: 12,
    name: '13.ª menor (♭13)',
    shortName: '13m',
    isCompound: true,
    consonance: 'imperfect',
    consonanceLabel: 'Tensión alterada',
    tonesText: '10 tonos',
    description: 'Sexta menor una octava arriba.',
    musicalRole: 'Resolución expresiva en dominantes alteradas V7(♭13).',
  },
  {
    id: 'M13',
    semitones: 21,
    letterSpan: 12,
    name: '13.ª mayor (13)',
    shortName: '13M',
    isCompound: true,
    consonance: 'imperfect',
    consonanceLabel: 'Consonancia imperfecta',
    tonesText: '10½ tonos',
    description: 'Sexta mayor una octava arriba; la extensión superior más luminosa.',
    musicalRole: 'Frecuente en acordes de dominante 13 y tónicas maj13.',
  },
];

export const ALL_STUDY_INTERVALS = [...SIMPLE_INTERVALS, ...COMPOUND_INTERVALS];

const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];

export function buildStudyIntervalPair(
  root: { letterIndex: number; accidental: number; octave: number },
  interval: IntervalStudyDef,
  direction: 'asc' | 'desc'
): [SpelledNote, SpelledNote] {
  const rootNat = NATURAL_PC[root.letterIndex];
  const rootPC = ((rootNat + root.accidental) % 12 + 12) % 12;
  const rootMidi = (root.octave + 1) * 12 + rootNat + root.accidental;
  const rootNote: SpelledNote = {
    letterIndex: root.letterIndex,
    accidental: root.accidental,
    pitchClass: rootPC,
    midi: rootMidi,
    octave: root.octave,
    diatonicStep: root.octave * 7 + root.letterIndex,
  };

  const sign = direction === 'asc' ? 1 : -1;
  const rawLetter = root.letterIndex + sign * interval.letterSpan;
  const targetLetter = ((rawLetter % 7) + 7) % 7;
  const octaveShift = Math.floor(rawLetter / 7);
  const targetOct = root.octave + octaveShift;
  const targetPC = ((rootPC + sign * interval.semitones) % 12 + 12) % 12;
  const targetNat = NATURAL_PC[targetLetter];
  let acc = ((targetPC - targetNat) % 12 + 12) % 12;
  if (acc > 6) acc -= 12;
  const targetMidi = (targetOct + 1) * 12 + targetNat + acc;

  const targetNote: SpelledNote = {
    letterIndex: targetLetter,
    accidental: acc,
    pitchClass: targetPC,
    midi: targetMidi,
    octave: targetOct,
    diatonicStep: targetOct * 7 + targetLetter,
  };

  return [rootNote, targetNote];
}
