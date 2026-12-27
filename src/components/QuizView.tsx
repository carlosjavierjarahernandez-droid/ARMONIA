import { useCallback, useEffect, useState } from 'react';
import { Volume2, CheckCircle2, XCircle, ArrowRight, RotateCcw, Eye, EyeOff } from 'lucide-react';
import {
  AccidentalDisplay,
  NotationSystem,
  QUIZ_INTERVALS,
  QUIZ_SEVENTHS,
  QUIZ_TRIADS,
  QuizChordDef,
  QuizIntervalDef,
  SpelledNote,
  formatNoteName,
  getEnharmonicCounterpart,
  pickSafeQuizChord,
  pickSafeQuizInterval,
} from '../theory/musicEngine';
import { audioEngine } from '../theory/audioEngine';
import { MusicStaff } from './MusicStaff';

export type QuizCategory = 'mixed' | 'intervals' | 'triads' | 'sevenths';
export type QuizModality = 'both' | 'visual' | 'audio';

interface QuizOption {
  id: string;
  label: string;
  subLabel?: string;
}

interface QuizQuestion {
  category: 'intervals' | 'triads' | 'sevenths';
  promptTitle: string;
  notes: SpelledNote[];
  displayMode: 'melodic' | 'chord';
  correctId: string;
  correctLabel: string;
  formulaLabel: string;
  explanation: string;
  options: QuizOption[];
  intervalDef?: QuizIntervalDef;
  chordDef?: QuizChordDef;
}

interface StatsByCat {
  correct: number;
  total: number;
}

interface QuizStats {
  correct: number;
  total: number;
  streak: number;
  bestStreak: number;
  byCategory: {
    intervals: StatsByCat;
    triads: StatsByCat;
    sevenths: StatsByCat;
  };
}

const STORAGE_KEY = 'armonia_quiz_stats_v1';

const DEFAULT_STATS: QuizStats = {
  correct: 0,
  total: 0,
  streak: 0,
  bestStreak: 0,
  byCategory: {
    intervals: { correct: 0, total: 0 },
    triads: { correct: 0, total: 0 },
    sevenths: { correct: 0, total: 0 },
  },
};

function loadStats(): QuizStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<QuizStats>;
    return {
      correct: parsed.correct ?? 0,
      total: parsed.total ?? 0,
      streak: parsed.streak ?? 0,
      bestStreak: parsed.bestStreak ?? 0,
      byCategory: {
        intervals: parsed.byCategory?.intervals ?? { correct: 0, total: 0 },
        triads: parsed.byCategory?.triads ?? { correct: 0, total: 0 },
        sevenths: parsed.byCategory?.sevenths ?? { correct: 0, total: 0 },
      },
    };
  } catch {
    return DEFAULT_STATS;
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateQuestion(
  category: QuizCategory,
  accidentalDisplay: AccidentalDisplay,
  lastCorrectId?: string
): QuizQuestion {
  const resolved: 'intervals' | 'triads' | 'sevenths' =
    category === 'mixed'
      ? (['intervals', 'triads', 'sevenths'] as const)[Math.floor(Math.random() * 3)]
      : category;

  if (resolved === 'intervals') {
    const candidates = QUIZ_INTERVALS.filter((i) => i.id !== lastCorrectId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? QUIZ_INTERVALS[0];
    const pair = pickSafeQuizInterval(chosen, accidentalDisplay);

    const distractors = shuffle(QUIZ_INTERVALS.filter((i) => i.id !== chosen.id)).slice(0, 3);
    const options = shuffle([chosen, ...distractors]).map((i) => ({
      id: i.id,
      label: i.name,
      subLabel: i.shortName,
    }));

    return {
      category: 'intervals',
      promptTitle: 'Identifica el intervalo musical',
      notes: pair,
      displayMode: 'melodic',
      correctId: chosen.id,
      correctLabel: chosen.name,
      formulaLabel: `${chosen.semitones} semitonos`,
      explanation: chosen.explanation,
      options,
      intervalDef: chosen,
    };
  }

  if (resolved === 'triads') {
    const candidates = QUIZ_TRIADS.filter((c) => c.id !== lastCorrectId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? QUIZ_TRIADS[0];
    const notes = pickSafeQuizChord(chosen, accidentalDisplay);

    const options = shuffle(QUIZ_TRIADS).map((c) => ({
      id: c.id,
      label: c.name,
      subLabel: c.shortSymbol,
    }));

    return {
      category: 'triads',
      promptTitle: 'Identifica la calidad de la tríada',
      notes,
      displayMode: 'chord',
      correctId: chosen.id,
      correctLabel: chosen.name,
      formulaLabel: chosen.formula,
      explanation: chosen.explanation,
      options,
      chordDef: chosen,
    };
  }

  // Sevenths
  const candidates = QUIZ_SEVENTHS.filter((c) => c.id !== lastCorrectId);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? QUIZ_SEVENTHS[0];
  const notes = pickSafeQuizChord(chosen, accidentalDisplay);

  const distractors = shuffle(QUIZ_SEVENTHS.filter((c) => c.id !== chosen.id)).slice(0, 3);
  const options = shuffle([chosen, ...distractors]).map((c) => ({
    id: c.id,
    label: c.name,
    subLabel: c.shortSymbol,
  }));

  return {
    category: 'sevenths',
    promptTitle: 'Identifica el acorde de séptima',
    notes,
    displayMode: 'chord',
    correctId: chosen.id,
    correctLabel: chosen.name,
    formulaLabel: chosen.formula,
    explanation: chosen.explanation,
    options,
    chordDef: chosen,
  };
}

interface QuizViewProps {
  notation: NotationSystem;
  accidentalDisplay: AccidentalDisplay;
  onActiveNotesChange: (midiNotes: number[], color?: string) => void;
}

const CATEGORY_LABELS: Record<QuizCategory, string> = {
  mixed: 'Mixto',
  intervals: 'Intervalos',
  triads: 'Tríadas',
  sevenths: 'Séptimas',
};

const MODALITY_LABELS: Record<QuizModality, string> = {
  both: 'Visual + Audio',
  visual: 'Solo pentagrama',
  audio: 'Solo oído',
};

export function QuizView({ notation, accidentalDisplay, onActiveNotesChange }: QuizViewProps) {
  const [category, setCategory] = useState<QuizCategory>('mixed');
  const [modality, setModality] = useState<QuizModality>('both');
  const [question, setQuestion] = useState<QuizQuestion>(() => generateQuestion('mixed', accidentalDisplay));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [intervalPlayMode, setIntervalPlayMode] = useState<'melodic' | 'harmonic'>('melodic');
  const [chordArpeggiated, setChordArpeggiated] = useState<boolean>(false);
  const [stats, setStats] = useState<QuizStats>(() => loadStats());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota errors
    }
  }, [stats]);

  const answered = selectedId !== null;
  const isCorrect = answered && selectedId === question.correctId;

  const playCurrentQuestion = useCallback(
    (q: QuizQuestion = question, options?: { melodicOverride?: 'melodic' | 'harmonic'; arpOverride?: boolean }) => {
      const midi = q.notes.map((n) => n.midi);
      onActiveNotesChange(midi, '#1E4D7B');

      if (q.category === 'intervals') {
        const mode = options?.melodicOverride ?? intervalPlayMode;
        audioEngine.playInterval(midi[0], midi[1], mode);
        window.setTimeout(() => onActiveNotesChange([], undefined), mode === 'melodic' ? 1400 : 1100);
      } else {
        const arp = options?.arpOverride ?? chordArpeggiated;
        audioEngine.playChord(midi, { arpeggiated: arp, durationSec: 1.75, velocity: 0.48, stepMs: 135 });
        window.setTimeout(() => onActiveNotesChange([], undefined), arp ? 1450 : 1050);
      }
    },
    [question, intervalPlayMode, chordArpeggiated, onActiveNotesChange]
  );

  const handleSelectCategory = (next: QuizCategory) => {
    audioEngine.stopAll();
    onActiveNotesChange([], undefined);
    setCategory(next);
    setSelectedId(null);
    setQuestion(generateQuestion(next, accidentalDisplay));
  };

  const handleSelectModality = (next: QuizModality) => {
    setModality(next);
  };

  const handleAnswer = (optionId: string) => {
    if (answered) return;
    setSelectedId(optionId);
    const correct = optionId === question.correctId;

    setStats((prev) => {
      const nextStreak = correct ? prev.streak + 1 : 0;
      const catPrev = prev.byCategory[question.category];
      return {
        correct: prev.correct + (correct ? 1 : 0),
        total: prev.total + 1,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        byCategory: {
          ...prev.byCategory,
          [question.category]: {
            correct: catPrev.correct + (correct ? 1 : 0),
            total: catPrev.total + 1,
          },
        },
      };
    });

    // Flash answered notes in result color
    onActiveNotesChange(
      question.notes.map((n) => n.midi),
      correct ? '#266957' : '#9F2A35'
    );
    window.setTimeout(() => onActiveNotesChange([], undefined), 900);
  };

  const handleNextQuestion = () => {
    audioEngine.stopAll();
    onActiveNotesChange([], undefined);
    const nextQ = generateQuestion(category, accidentalDisplay, question.correctId);
    setSelectedId(null);
    setQuestion(nextQ);
    if (modality === 'audio' || modality === 'both') {
      window.setTimeout(() => playCurrentQuestion(nextQ), 80);
    }
  };

  const handleResetStats = () => {
    setStats(DEFAULT_STATS);
  };

  const showStaff = modality !== 'audio' || answered;
  const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  const spelledList = question.notes.map((n) => formatNoteName(n, notation)).join(' – ');
  const enharmonicNotes = question.notes
    .map((n) => {
      const eq = getEnharmonicCounterpart(n);
      return eq ? `${formatNoteName(n, notation)} = ${formatNoteName(eq, notation)}` : null;
    })
    .filter((x): x is string => x !== null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Main Quiz Stage */}
      <section className="lg:col-span-8 bg-white border border-[#DFE3EA] rounded-xl p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs text-[#6E7784] mb-1">
              Evaluación interactiva · {CATEGORY_LABELS[question.category]}
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-medium text-[#14181F] tracking-tight">
              {question.promptTitle}
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg">
            {(['mixed', 'intervals', 'triads', 'sevenths'] as QuizCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-ring ${
                  category === cat ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* Modality bar (Visual + Audio / Solo pentagrama / Solo oído) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#EAEDF2]">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#6E7784]">Modo:</span>
            {(['both', 'visual', 'audio'] as QuizModality[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleSelectModality(m)}
                className={`font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  modality === m
                    ? 'text-[#1E4D7B] underline underline-offset-4'
                    : 'text-[#525A66] hover:text-[#14181F]'
                }`}
              >
                {MODALITY_LABELS[m]}
              </button>
            ))}
          </div>

          {/* Playback Controls */}
          <div className="flex items-center gap-2">
            {question.category === 'intervals' ? (
              <button
                type="button"
                onClick={() => {
                  const next = intervalPlayMode === 'melodic' ? 'harmonic' : 'melodic';
                  setIntervalPlayMode(next);
                  playCurrentQuestion(question, { melodicOverride: next });
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-[#525A66] border border-[#DFE3EA] hover:border-[#B8C1CE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {intervalPlayMode === 'melodic' ? 'Melódico' : 'Armónico'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const next = !chordArpeggiated;
                  setChordArpeggiated(next);
                  playCurrentQuestion(question, { arpOverride: next });
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-[#525A66] border border-[#DFE3EA] hover:border-[#B8C1CE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {chordArpeggiated ? 'Arpegio' : 'Bloque'}
              </button>
            )}

            <button
              type="button"
              onClick={() => playCurrentQuestion()}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E4D7B] hover:bg-[#173D61] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-ring"
            >
              <Volume2 className="w-3.5 h-3.5" />
              {question.category === 'intervals' ? 'Escuchar intervalo' : 'Escuchar acorde'}
            </button>
          </div>
        </div>

        {/* Visual Staff Stage or Audio-Only Curtain */}
        <div className="bg-[#FAFBFD] border border-[#EAEDF2] rounded-lg p-5 mb-6 min-h-[168px] flex flex-col items-center justify-center">
          {showStaff ? (
            <div className="w-full max-w-[420px] mx-auto">
              <MusicStaff
                notes={question.notes}
                mode={question.displayMode}
                notation={notation}
                showLabels={answered}
                hideAccidentalsFromKey={false}
                accentColor={answered ? (isCorrect ? '#266957' : '#9F2A35') : '#1E4D7B'}
                activeIndex={answered ? (question.displayMode === 'chord' ? 0 : null) : null}
                caption={
                  answered
                    ? `Notas exactas: ${spelledList}`
                    : 'Lee la altura exacta en clave de Sol y confirma con tu oído.'
                }
                onNoteClick={(note) => {
                  if (modality !== 'visual') {
                    onActiveNotesChange([note.midi], '#1E4D7B');
                    audioEngine.playNote(note.midi, 0.9, 0.54);
                    window.setTimeout(() => onActiveNotesChange([], undefined), 550);
                  }
                }}
              />
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#EFF1F4] text-[#525A66] mb-3">
                <EyeOff className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[#14181F]">
                Pentagrama oculto (modo solo oído)
              </p>
              <p className="text-xs text-[#6E7784] mt-1">
                Pulsa «{question.category === 'intervals' ? 'Escuchar intervalo' : 'Escuchar acorde'}» y responde. Las notas aparecerán al finalizar.
              </p>
            </div>
          )}
        </div>

        {/* Multiple-Choice Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {question.options.map((opt) => {
            const isSelected = selectedId === opt.id;
            const isOptionCorrect = opt.id === question.correctId;

            let cls = 'bg-white border-[#DFE3EA] hover:border-[#1E4D7B] text-[#14181F]';
            if (answered) {
              if (isOptionCorrect) {
                cls = 'bg-[#E7F2EE] border-[#266957] text-[#1B4E40]';
              } else if (isSelected && !isOptionCorrect) {
                cls = 'bg-[#F9EBEB] border-[#9F2A35] text-[#781E27]';
              } else {
                cls = 'bg-[#FAFBFD] border-[#EAEDF2] text-[#6E7784]';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={answered}
                onClick={() => handleAnswer(opt.id)}
                className={`p-4 rounded-lg border text-left transition-colors duration-150 flex items-center justify-between gap-3 focus-ring ${
                  answered ? 'cursor-default' : 'cursor-pointer'
                } ${cls}`}
              >
                <div>
                  <div className="text-sm font-semibold">{opt.label}</div>
                  {opt.subLabel && (
                    <div className="font-mono-num text-xs opacity-75 mt-0.5">
                      {opt.subLabel}
                    </div>
                  )}
                </div>
                {answered && isOptionCorrect && (
                  <CheckCircle2 className="w-4 h-4 text-[#266957] shrink-0" />
                )}
                {answered && isSelected && !isOptionCorrect && (
                  <XCircle className="w-4 h-4 text-[#9F2A35] shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback & Next Question Action */}
        {answered && (
          <div
            className={`mt-6 p-5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              isCorrect
                ? 'bg-[#E7F2EE]/65 border-[#266957]/35'
                : 'bg-[#F9EBEB]/65 border-[#9F2A35]/35'
            }`}
          >
            <div className="space-y-1">
              <div
                className="text-sm font-semibold flex items-center gap-1.5"
                style={{ color: isCorrect ? '#266957' : '#9F2A35' }}
              >
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Correcto: {question.correctLabel}
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4" />
                    Respuesta correcta: {question.correctLabel}
                  </>
                )}
              </div>
              <p className="text-xs text-[#39424E] leading-relaxed">
                <span className="font-mono-num font-medium">{spelledList}</span> · {question.formulaLabel}. {question.explanation}
                {enharmonicNotes.length > 0 && (
                  <span className="block mt-1 text-[#525A66]">
                    Enarmonía: <span className="font-mono-num">{enharmonicNotes.join(' · ')}</span>
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="px-4 py-2 text-xs font-medium text-white bg-[#14181F] hover:bg-[#272D36] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-ring"
            >
              Siguiente
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Right: Session Progress & Category Breakdown */}
      <aside className="lg:col-span-4 flex flex-col gap-6">
        <div className="bg-white border border-[#DFE3EA] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#14181F]">
              Progreso guardado
            </h3>
            {stats.total > 0 && (
              <button
                type="button"
                onClick={handleResetStats}
                className="text-xs text-[#6E7784] hover:text-[#14181F] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reiniciar
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 pb-5 border-b border-[#EAEDF2]">
            <div>
              <div className="font-mono-num text-2xl font-medium text-[#14181F]">
                {stats.correct}/{stats.total}
              </div>
              <div className="text-[11px] text-[#6E7784] mt-0.5">Aciertos</div>
            </div>
            <div>
              <div className="font-mono-num text-2xl font-medium text-[#1E4D7B]">
                {accuracy}%
              </div>
              <div className="text-[11px] text-[#6E7784] mt-0.5">Precisión</div>
            </div>
            <div>
              <div className="font-mono-num text-2xl font-medium text-[#266957]">
                {stats.streak}
              </div>
              <div className="text-[11px] text-[#6E7784] mt-0.5">Racha</div>
            </div>
          </div>

          <div className="pt-4 space-y-3">
            {(['intervals', 'triads', 'sevenths'] as const).map((cat) => {
              const s = stats.byCategory[cat];
              const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[#525A66] font-medium">{CATEGORY_LABELS[cat]}</span>
                    <span className="font-mono-num text-[#6E7784]">
                      {s.correct}/{s.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#EFF1F4] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1E4D7B] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          {stats.bestStreak > 0 && (
            <p className="mt-4 pt-3 border-t border-[#EAEDF2] text-xs text-[#6E7784]">
              Mejor racha registrada: <strong className="font-mono-num text-[#14181F]">{stats.bestStreak}</strong> respuestas consecutivas.
            </p>
          )}
        </div>

        <div className="bg-white border border-[#DFE3EA] rounded-xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14181F] mb-2">
            <Eye className="w-4 h-4 text-[#1E4D7B]" />
            Consejo de estudio
          </div>
          <p className="text-sm text-[#525A66] leading-relaxed">
            En los intervalos, observa primero el número de líneas y espacios que separan las dos notas antes de contar semitonos. En las séptimas, distingue si el tritono cae entre la 3.ª y 7.ª (dominante) o entre la fundamental y 5.ª (semidisminuido).
          </p>
        </div>
      </aside>
    </div>
  );
}
