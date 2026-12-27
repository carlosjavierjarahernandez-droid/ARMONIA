/**
 * Motor riguroso de armonía cromática tonal:
 * - Dominantes secundarias (V⁷/X)
 * - Sustitutos tritonales (subV⁷, subV⁷/X)
 * - Acorde napolitano (♭II / N⁶)
 * - Sextas aumentadas: Italiana (It⁺⁶), Francesa (Fr⁺⁶) y Alemana (Ger⁺⁶)
 */

import {
  KeySignature,
  Mode,
  NotationSystem,
  SpelledNote,
  buildDiatonicChord,
  buildScale,
  formatNoteName,
  getActiveRoot,
  getEnharmonicCounterpart,
} from './musicEngine';

export type ChromaticFamily = 'secondary' | 'tritone' | 'neapolitan' | 'aug6';

export interface ChromaticChordItem {
  id: string;
  family: ChromaticFamily;
  roman: string;
  name: string;
  symbolLatin: string;
  symbolAnglo: string;
  notes: SpelledNote[];          // exact spelled chord tones (sorted low -> high)
  voicedMidi: number[];
  resolutionLabel: string;
  resolutionNotes: SpelledNote[]; // immediate target chord
  contextChords: {
    roman: string;
    symbolLatin: string;
    symbolAnglo: string;
    notes: SpelledNote[];
    midi: number[];
    role: 'setup' | 'chromatic' | 'resolution';
  }[];
  keyFeature: string;
  explanation: string;
  sharedTritone?: string;
}

const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];
const ROMAN_MAJOR = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const ROMAN_MINOR = ['i', 'ii°', 'III', 'iv', 'V', 'VI', 'VII'];

function spellByPC(letterIndex: number, targetPC: number, octave: number): SpelledNote {
  const li = ((letterIndex % 7) + 7) % 7;
  const modPC = ((targetPC % 12) + 12) % 12;
  const nat = NATURAL_PC[li];
  let acc = ((modPC - nat) % 12 + 12) % 12;
  if (acc > 6) acc -= 12;
  const midi = (octave + 1) * 12 + nat + acc;
  return {
    letterIndex: li,
    accidental: acc,
    pitchClass: modPC,
    midi,
    octave,
    diatonicStep: octave * 7 + li,
  };
}

function buildDominant7FromRoot(root: SpelledNote, startOctave = 4): SpelledNote[] {
  const intervals = [
    { span: 0, semi: 0 },
    { span: 2, semi: 4 },
    { span: 4, semi: 7 },
    { span: 6, semi: 10 },
  ];
  const notes = intervals.map(({ span, semi }) => {
    const li = (root.letterIndex + span) % 7;
    const oct = startOctave + Math.floor((root.letterIndex + span) / 7);
    const pc = (root.pitchClass + semi) % 12;
    return spellByPC(li, pc, oct);
  });
  // Keep comfortable register on treble staff
  const high = notes[notes.length - 1].midi;
  if (high > 81) {
    return notes.map((n) => spellByPC(n.letterIndex, n.pitchClass, n.octave - 1));
  }
  return notes;
}

function formatSymbol(root: SpelledNote, suffix: string, notation: NotationSystem, bass?: SpelledNote): string {
  const base = `${formatNoteName(root, notation)}${suffix}`;
  return bass ? `${base}/${formatNoteName(bass, notation)}` : base;
}

function enhPairText(n: SpelledNote, notation: NotationSystem): string {
  const eq = getEnharmonicCounterpart(n);
  return eq ? `${formatNoteName(n, notation)} (= ${formatNoteName(eq, notation)})` : formatNoteName(n, notation);
}

export function buildChromaticHarmonyItems(
  keySig: KeySignature,
  mode: Mode,
  notation: NotationSystem
): ChromaticChordItem[] {
  const items: ChromaticChordItem[] = [];
  const scaleType = mode === 'major' ? 'major' : 'harmonic_minor';
  const natScale = buildScale(keySig, mode === 'major' ? 'major' : 'natural_minor', 4).slice(0, 7);
  const tonicRoot = getActiveRoot(keySig, mode);
  const tonicChord = buildDiatonicChord(keySig, scaleType, 1, false, 0, 4);
  const domChord = buildDiatonicChord(keySig, scaleType, 5, true, 0, 4);
  const cad64Chord = buildDiatonicChord(keySig, scaleType, 1, false, 2, 4);

  // =========================================================================
  // 1. DOMINANTES SECUNDARIAS (V⁷/X)
  // =========================================================================
  const secTargets = mode === 'major' ? [2, 3, 4, 5, 6] : [3, 4, 5, 6];
  const romanList = mode === 'major' ? ROMAN_MAJOR : ROMAN_MINOR;

  for (const deg of secTargets) {
    const targetChord = buildDiatonicChord(
      keySig,
      deg === 5 ? scaleType : mode === 'major' ? 'major' : 'natural_minor',
      deg,
      false,
      0,
      4
    );
    const targetRoot = natScale[deg - 1].note;
    // Root of V7/X is a perfect fifth above targetRoot (letterSpan +4, +7 semitones)
    const secRoot = spellByPC(targetRoot.letterIndex + 4, targetRoot.pitchClass + 7, 4);
    const secNotes = buildDominant7FromRoot(secRoot, 4);
    const targetRoman = romanList[deg - 1];

    items.push({
      id: `sec_${deg}`,
      family: 'secondary',
      roman: `V⁷/${targetRoman}`,
      name: `Dominante secundaria de ${targetRoman}`,
      symbolLatin: formatSymbol(secRoot, '7', 'latin'),
      symbolAnglo: formatSymbol(secRoot, '7', 'anglo'),
      notes: secNotes,
      voicedMidi: secNotes.map((n) => n.midi),
      resolutionLabel: `Resuelve a ${targetRoman} (${notation === 'latin' ? targetChord.symbolLatin : targetChord.symbolAnglo})`,
      resolutionNotes: targetChord.notes,
      contextChords: [
        {
          roman: tonicChord.roman,
          symbolLatin: tonicChord.symbolLatin,
          symbolAnglo: tonicChord.symbolAnglo,
          notes: tonicChord.notes,
          midi: tonicChord.voicedMidi,
          role: 'setup',
        },
        {
          roman: `V⁷/${targetRoman}`,
          symbolLatin: formatSymbol(secRoot, '7', 'latin'),
          symbolAnglo: formatSymbol(secRoot, '7', 'anglo'),
          notes: secNotes,
          midi: secNotes.map((n) => n.midi),
          role: 'chromatic',
        },
        {
          roman: targetRoman,
          symbolLatin: targetChord.symbolLatin,
          symbolAnglo: targetChord.symbolAnglo,
          notes: targetChord.notes,
          midi: targetChord.voicedMidi,
          role: 'resolution',
        },
      ],
      keyFeature: `Sensible aplicada: ${formatNoteName(secNotes[1], notation)} → ${formatNoteName(targetRoot, notation)}`,
      explanation: `Acorde de séptima de dominante construido una quinta justa por encima de ${targetRoman}. Toniciza temporalmente ese grado mediante su propia sensible (${formatNoteName(secNotes[1], notation)}).`,
    });
  }

  // =========================================================================
  // 2. SUSTITUTOS TRITONALES (subV⁷)
  // =========================================================================
  const subTargets = mode === 'major'
    ? [
        { targetDeg: 1, roman: 'subV⁷', targetRoman: 'I', label: 'Sustituto tritonal de V⁷' },
        { targetDeg: 2, roman: 'subV⁷/ii', targetRoman: 'ii', label: 'Sustituto tritonal de V⁷/ii' },
        { targetDeg: 5, roman: 'subV⁷/V', targetRoman: 'V', label: 'Sustituto tritonal de V⁷/V' },
      ]
    : [
        { targetDeg: 1, roman: 'subV⁷', targetRoman: 'i', label: 'Sustituto tritonal de V⁷' },
        { targetDeg: 4, roman: 'subV⁷/iv', targetRoman: 'iv', label: 'Sustituto tritonal de V⁷/iv' },
        { targetDeg: 5, roman: 'subV⁷/V', targetRoman: 'V', label: 'Sustituto tritonal de V⁷/V' },
      ];

  for (const st of subTargets) {
    const targetChord = buildDiatonicChord(
      keySig,
      st.targetDeg === 5 ? scaleType : mode === 'major' ? 'major' : 'natural_minor',
      st.targetDeg,
      false,
      0,
      4
    );
    const targetRoot = natScale[st.targetDeg - 1].note;
    // Standard dominant root is +7 st; tritone sub is a minor second above target (+1 st, letter +1)
    const domRoot = spellByPC(targetRoot.letterIndex + 4, targetRoot.pitchClass + 7, 4);
    const subRoot = spellByPC(targetRoot.letterIndex + 1, targetRoot.pitchClass + 1, 4);
    const subNotes = buildDominant7FromRoot(subRoot, 4);

    const thirdDom = spellByPC(domRoot.letterIndex + 2, domRoot.pitchClass + 4, 4);
    const seventhDom = spellByPC(domRoot.letterIndex + 6, domRoot.pitchClass + 10, 4);

    items.push({
      id: `sub_${st.targetDeg}`,
      family: 'tritone',
      roman: st.roman,
      name: st.label,
      symbolLatin: formatSymbol(subRoot, '7', 'latin'),
      symbolAnglo: formatSymbol(subRoot, '7', 'anglo'),
      notes: subNotes,
      voicedMidi: subNotes.map((n) => n.midi),
      resolutionLabel: `Desciende por semitono a ${st.targetRoman} (${notation === 'latin' ? targetChord.symbolLatin : targetChord.symbolAnglo})`,
      resolutionNotes: targetChord.notes,
      sharedTritone: `Tritono compartido: ${formatNoteName(thirdDom, notation)} – ${formatNoteName(seventhDom, notation)}  ↔  ${enhPairText(subNotes[3], notation)} – ${formatNoteName(subNotes[1], notation)}`,
      contextChords: [
        {
          roman: tonicChord.roman,
          symbolLatin: tonicChord.symbolLatin,
          symbolAnglo: tonicChord.symbolAnglo,
          notes: tonicChord.notes,
          midi: tonicChord.voicedMidi,
          role: 'setup',
        },
        {
          roman: st.roman,
          symbolLatin: formatSymbol(subRoot, '7', 'latin'),
          symbolAnglo: formatSymbol(subRoot, '7', 'anglo'),
          notes: subNotes,
          midi: subNotes.map((n) => n.midi),
          role: 'chromatic',
        },
        {
          roman: st.targetRoman,
          symbolLatin: targetChord.symbolLatin,
          symbolAnglo: targetChord.symbolAnglo,
          notes: targetChord.notes,
          midi: targetChord.voicedMidi,
          role: 'resolution',
        },
      ],
      keyFeature: `Bajo cromático descendente: ${formatNoteName(subRoot, notation)} → ${formatNoteName(targetRoot, notation)}`,
      explanation: `Reemplaza al dominante situado a un tritono de distancia (${formatNoteName(domRoot, notation)}7). Ambos acordes comparten exactamente el mismo tritono (3.ª y 7.ª invertidas enarmónicamente), lo que permite resolver suavemente por semitono descendente.`,
    });
  }

  // =========================================================================
  // 3. ACORDE NAPOLITANO (N⁶ / ♭II⁶)
  // =========================================================================
  const b2Root = spellByPC(tonicRoot.letterIndex + 1, tonicRoot.pitchClass + 1, 4); // ♭2
  const n3 = spellByPC(tonicRoot.letterIndex + 3, tonicRoot.pitchClass + 5, 4);     // 4 (bajo en N6)
  const n5 = spellByPC(tonicRoot.letterIndex + 5, tonicRoot.pitchClass + 8, 4);     // ♭6
  const b2Oct = spellByPC(b2Root.letterIndex, b2Root.pitchClass, n5.midi > 72 ? b2Root.octave : 5);
  const n6Notes: SpelledNote[] = [n3, n5, b2Oct].sort((a, b) => a.midi - b.midi);
  const nRootNotes: SpelledNote[] = [b2Root, n3, n5].sort((a, b) => a.midi - b.midi);

  items.push({
    id: 'neapolitan_6',
    family: 'neapolitan',
    roman: 'N⁶ (♭II⁶)',
    name: 'Acorde de Sexta Napolitana',
    symbolLatin: formatSymbol(b2Root, '', 'latin', n3),
    symbolAnglo: formatSymbol(b2Root, '', 'anglo', n3),
    notes: n6Notes,
    voicedMidi: n6Notes.map((n) => n.midi),
    resolutionLabel: `Predominante: N⁶ → ${cad64Chord.roman} → ${domChord.roman} → ${tonicChord.roman}`,
    resolutionNotes: domChord.notes,
    contextChords: [
      {
        roman: tonicChord.roman,
        symbolLatin: tonicChord.symbolLatin,
        symbolAnglo: tonicChord.symbolAnglo,
        notes: tonicChord.notes,
        midi: tonicChord.voicedMidi,
        role: 'setup',
      },
      {
        roman: 'N⁶',
        symbolLatin: formatSymbol(b2Root, '', 'latin', n3),
        symbolAnglo: formatSymbol(b2Root, '', 'anglo', n3),
        notes: n6Notes,
        midi: n6Notes.map((n) => n.midi),
        role: 'chromatic',
      },
      {
        roman: domChord.roman,
        symbolLatin: domChord.symbolLatin,
        symbolAnglo: domChord.symbolAnglo,
        notes: domChord.notes,
        midi: domChord.voicedMidi,
        role: 'resolution',
      },
      {
        roman: tonicChord.roman,
        symbolLatin: tonicChord.symbolLatin,
        symbolAnglo: tonicChord.symbolAnglo,
        notes: tonicChord.notes,
        midi: tonicChord.voicedMidi,
        role: 'resolution',
      },
    ],
    keyFeature: `Bajo en el IV grado (${formatNoteName(n3, notation)}) · 2.ª rebajada (${formatNoteName(b2Root, notation)})`,
    explanation: `Tríada mayor construida sobre el II grado rebajado (♭II), habitualmente en primera inversión (N⁶) con la función de subdominante intensa. La nota ${formatNoteName(b2Root, notation)} tiende a descender hacia la sensible del acorde dominante.`,
  });

  items.push({
    id: 'neapolitan_root',
    family: 'neapolitan',
    roman: 'N (♭II)',
    name: 'Napolitano en estado fundamental',
    symbolLatin: formatSymbol(b2Root, '', 'latin'),
    symbolAnglo: formatSymbol(b2Root, '', 'anglo'),
    notes: nRootNotes,
    voicedMidi: nRootNotes.map((n) => n.midi),
    resolutionLabel: `Color dramático: ♭II → ${domChord.roman} → ${tonicChord.roman}`,
    resolutionNotes: domChord.notes,
    contextChords: [
      {
        roman: tonicChord.roman,
        symbolLatin: tonicChord.symbolLatin,
        symbolAnglo: tonicChord.symbolAnglo,
        notes: tonicChord.notes,
        midi: tonicChord.voicedMidi,
        role: 'setup',
      },
      {
        roman: '♭II',
        symbolLatin: formatSymbol(b2Root, '', 'latin'),
        symbolAnglo: formatSymbol(b2Root, '', 'anglo'),
        notes: nRootNotes,
        midi: nRootNotes.map((n) => n.midi),
        role: 'chromatic',
      },
      {
        roman: domChord.roman,
        symbolLatin: domChord.symbolLatin,
        symbolAnglo: domChord.symbolAnglo,
        notes: domChord.notes,
        midi: domChord.voicedMidi,
        role: 'resolution',
      },
      {
        roman: tonicChord.roman,
        symbolLatin: tonicChord.symbolLatin,
        symbolAnglo: tonicChord.symbolAnglo,
        notes: tonicChord.notes,
        midi: tonicChord.voicedMidi,
        role: 'resolution',
      },
    ],
    keyFeature: `Tríada mayor sobre ♭II: ${nRootNotes.map((n) => formatNoteName(n, notation)).join(' – ')}`,
    explanation: `Aunque en el periodo clásico se prefiere en primera inversión (N⁶), en el Romanticismo y el siglo XX aparece con frecuencia en estado fundamental, explotando el salto de quinta disminuida/tritono en el bajo hacia el V.`,
  });

  // =========================================================================
  // 4. SEXTAS AUMENTADAS (It⁺⁶, Fr⁺⁶, Ger⁺⁶)
  // =========================================================================
  // Bass = ♭6, Top = ♯4 (forming the signature augmented 6th expanding to 5–5!)
  const b6 = spellByPC(tonicRoot.letterIndex + 5, tonicRoot.pitchClass + 8, 3);  // ♭6 (lower)
  const g1 = spellByPC(tonicRoot.letterIndex, tonicRoot.pitchClass, 4);           // 1
  const g2 = spellByPC(tonicRoot.letterIndex + 1, tonicRoot.pitchClass + 2, 4);   // 2 (French)
  const gb3 = spellByPC(tonicRoot.letterIndex + 2, tonicRoot.pitchClass + 3, 4);  // ♭3 (German)
  const s4 = spellByPC(tonicRoot.letterIndex + 3, tonicRoot.pitchClass + 6, 4);   // ♯4 (upper)

  const keepAbove = (n: SpelledNote, minMidi: number): SpelledNote =>
    n.midi <= minMidi ? spellByPC(n.letterIndex, n.pitchClass, n.octave + 1) : n;

  const itNotes = [b6, keepAbove(g1, b6.midi), keepAbove(s4, keepAbove(g1, b6.midi).midi)].sort((a, b) => a.midi - b.midi);
  const frNotes = [b6, keepAbove(g1, b6.midi), keepAbove(g2, b6.midi), keepAbove(s4, b6.midi + 4)].sort((a, b) => a.midi - b.midi);
  const gerNotes = [b6, keepAbove(g1, b6.midi), keepAbove(gb3, b6.midi), keepAbove(s4, b6.midi + 4)].sort((a, b) => a.midi - b.midi);

  const aug6Label = `${formatNoteName(b6, notation)} → ${formatNoteName(s4, notation)} (6.ª aum.)`;
  const domNoteName = formatNoteName(spellByPC(tonicRoot.letterIndex + 4, tonicRoot.pitchClass + 7, 4), notation);

  const makeAug6Context = (roman: string, notes: SpelledNote[], includeCad64: boolean) => [
    {
      roman: tonicChord.roman,
      symbolLatin: tonicChord.symbolLatin,
      symbolAnglo: tonicChord.symbolAnglo,
      notes: tonicChord.notes,
      midi: tonicChord.voicedMidi,
      role: 'setup' as const,
    },
    {
      roman,
      symbolLatin: `${roman} (${formatNoteName(b6, 'latin')})`,
      symbolAnglo: `${roman} (${formatNoteName(b6, 'anglo')})`,
      notes,
      midi: notes.map((n) => n.midi),
      role: 'chromatic' as const,
    },
    ...(includeCad64
      ? [{
          roman: cad64Chord.roman,
          symbolLatin: cad64Chord.symbolLatin,
          symbolAnglo: cad64Chord.symbolAnglo,
          notes: cad64Chord.notes,
          midi: cad64Chord.voicedMidi,
          role: 'resolution' as const,
        }]
      : []),
    {
      roman: domChord.roman,
      symbolLatin: domChord.symbolLatin,
      symbolAnglo: domChord.symbolAnglo,
      notes: domChord.notes,
      midi: domChord.voicedMidi,
      role: 'resolution' as const,
    },
  ];

  items.push({
    id: 'it_aug6',
    family: 'aug6',
    roman: 'It⁺⁶',
    name: 'Sexta Italiana',
    symbolLatin: `It⁺⁶ (bajo ${formatNoteName(b6, 'latin')})`,
    symbolAnglo: `It⁺⁶ (bajo ${formatNoteName(b6, 'anglo')})`,
    notes: itNotes,
    voicedMidi: itNotes.map((n) => n.midi),
    resolutionLabel: `Expansión hacia ${domNoteName} (${domChord.roman})`,
    resolutionNotes: domChord.notes,
    contextChords: makeAug6Context('It⁺⁶', itNotes, false),
    keyFeature: `${aug6Label} + tónica (${formatNoteName(g1, notation)})`,
    explanation: `La forma más sobria de sexta aumentada: tres notas distintas (♭6 – 1 – ♯4). Ambas voces extremas resuelven por movimiento contrario de semitono hacia la octava de la dominante (${domNoteName}).`,
  });

  items.push({
    id: 'fr_aug6',
    family: 'aug6',
    roman: 'Fr⁺⁶',
    name: 'Sexta Francesa',
    symbolLatin: `Fr⁺⁶ (bajo ${formatNoteName(b6, 'latin')})`,
    symbolAnglo: `Fr⁺⁶ (bajo ${formatNoteName(b6, 'anglo')})`,
    notes: frNotes,
    voicedMidi: frNotes.map((n) => n.midi),
    resolutionLabel: `Expansión hacia ${domNoteName} (${domChord.roman})`,
    resolutionNotes: domChord.notes,
    contextChords: makeAug6Context('Fr⁺⁶', frNotes, false),
    keyFeature: `${aug6Label} + tónica (${formatNoteName(g1, notation)}) y 2.ª (${formatNoteName(g2, notation)})`,
    explanation: `Añade el 2.º grado natural (♭6 – 1 – 2 – ♯4), formando un par de tonos enteros y dos tritonos simétricos. Su sonoridad es punzante y característica del periodo romántico.`,
  });

  items.push({
    id: 'ger_aug6',
    family: 'aug6',
    roman: 'Ger⁺⁶',
    name: 'Sexta Alemana',
    symbolLatin: `Ger⁺⁶ (bajo ${formatNoteName(b6, 'latin')})`,
    symbolAnglo: `Ger⁺⁶ (bajo ${formatNoteName(b6, 'anglo')})`,
    notes: gerNotes,
    voicedMidi: gerNotes.map((n) => n.midi),
    resolutionLabel: `Resuelve por ${cad64Chord.roman} → ${domChord.roman} (evita 5.as paralelas)`,
    resolutionNotes: cad64Chord.notes,
    sharedTritone: `Enarmónica del acorde ${formatSymbol(b6, '7', notation)}: ${enhPairText(s4, notation)}`,
    contextChords: makeAug6Context('Ger⁺⁶', gerNotes, true),
    keyFeature: `${aug6Label} + tónica (${formatNoteName(g1, notation)}) y ♭3 (${formatNoteName(gb3, notation)})`,
    explanation: `La más plena y potente (♭6 – 1 – ♭3 – ♯4). Suena idéntica a un acorde de séptima de dominante sobre ♭6, pero el intervalo de sexta aumentada expande hacia la dominante; suele pasar por ${cad64Chord.roman} para evitar quintas paralelas.`,
  });

  return items;
}
