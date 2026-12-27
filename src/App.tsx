import { useCallback, useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  ALL_KEY_SIGNATURES,
  AccidentalDisplay,
  CIRCLE_OF_FIFTHS,
  KeySignature,
  Mode,
  NotationSystem,
  SCALE_PATTERNS,
  ScaleType,
  buildDiatonicChord,
  buildScale,
  formatNoteName,
  getKeyLabel,
  getKeySignatureCountLabel,
  resolveKeyForAccidentalDisplay,
} from './theory/musicEngine';
import { audioEngine } from './theory/audioEngine';
import { CircleView } from './components/CircleView';
import { ScalesView } from './components/ScalesView';
import { ChordsView } from './components/ChordsView';
import { ChromaticView } from './components/ChromaticView';
import { CadencesView } from './components/CadencesView';
import { QuizView } from './components/QuizView';
import { IntervalsView } from './components/IntervalsView';
import { PianoKeyboard } from './components/PianoKeyboard';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type ActiveTab = 'circulo' | 'intervalos' | 'escalas' | 'acordes' | 'cromatica' | 'cadencias' | 'cuestionario';

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'circulo', label: 'Círculo' },
  { id: 'intervalos', label: 'Intervalos' },
  { id: 'escalas', label: 'Escalas' },
  { id: 'acordes', label: 'Acordes' },
  { id: 'cromatica', label: 'Cromática' },
  { id: 'cadencias', label: 'Cadencias' },
  { id: 'cuestionario', label: 'Cuestionario' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('circulo');
  const [keySig, setKeySig] = useState<KeySignature>(CIRCLE_OF_FIFTHS[0]); // Do mayor / La menor
  const [mode, setMode] = useState<Mode>('major');
  const [scaleType, setScaleType] = useState<ScaleType>('major');
  const [notation, setNotation] = useState<NotationSystem>('latin');
  const [accidentalDisplay, setAccidentalDisplay] = useState<AccidentalDisplay>('both');

  const [activeMidiNotes, setActiveMidiNotes] = useState<number[]>([]);
  const [activeAccentColor, setActiveAccentColor] = useState<string>('#1E4D7B');

  const handleActiveNotesChange = useCallback((midiNotes: number[], color?: string) => {
    setActiveMidiNotes(midiNotes);
    if (color) setActiveAccentColor(color);
  }, []);

  const handleSelectKey = useCallback((nextKey: KeySignature, nextMode?: Mode) => {
    setKeySig(nextKey);
    if (nextMode) {
      setMode(nextMode);
      setScaleType(nextMode === 'major' ? 'major' : 'natural_minor');
    }
  }, []);

  const handleScaleTypeChange = useCallback((nextType: ScaleType) => {
    setScaleType(nextType);
    setMode(SCALE_PATTERNS[nextType].modeBase);
  }, []);

  const handlePrimaryListen = () => {
    const chord = buildDiatonicChord(
      keySig,
      mode === 'major' ? 'major' : 'natural_minor',
      1,
      false,
      0,
      4
    );
    handleActiveNotesChange(chord.voicedMidi, '#1E4D7B');
    audioEngine.playChord(chord.voicedMidi, { durationSec: 1.5, velocity: 0.5 });
    window.setTimeout(() => handleActiveNotesChange([], undefined), 900);
  };

  const scalePitchClasses = useMemo(() => {
    if (activeTab === 'cuestionario' || activeTab === 'intervalos') return [];
    const activeScale = buildScale(keySig, scaleType, 4).slice(0, -1);
    return activeScale.map((d) => d.note.pitchClass);
  }, [keySig, scaleType, activeTab]);

  const rootPitchClass = useMemo(() => {
    if (activeTab === 'cuestionario' || activeTab === 'intervalos') return null;
    return mode === 'major' ? keySig.majorRoot.pitchClass : keySig.minorRoot.pitchClass;
  }, [keySig, mode, activeTab]);

  const preferFlats = keySig.accidentalType === 'flat';
  const orderedKeys = useMemo(
    () =>
      [...ALL_KEY_SIGNATURES].sort((a, b) => {
        // Order: 0 first, then sharps 1♯..7♯, then flats 1♭..7♭
        const rank = (k: KeySignature) =>
          k.accidentalsCount === 0 ? 0 : k.accidentalsCount > 0 ? k.accidentalsCount : 10 + Math.abs(k.accidentalsCount);
        return rank(a) - rank(b);
      }),
    []
  );

  const handleAccidentalDisplayChange = useCallback(
    (next: AccidentalDisplay) => {
      setAccidentalDisplay(next);
      setKeySig((prev) => resolveKeyForAccidentalDisplay(prev, next));
    },
    []
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#14181F]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#DFE3EA]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('circulo')}
            className="font-display text-xl font-semibold tracking-tight text-[#14181F] whitespace-nowrap shrink-0 cursor-pointer focus-ring rounded"
          >
            Armonía
          </button>

          {/* Zone 2: 7 concise single-line nav links */}
          <nav
            className="hidden lg:flex items-center gap-5 text-sm font-medium"
            aria-label="Navegación principal"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    audioEngine.stopAll();
                    setActiveMidiNotes([]);
                    setActiveTab(item.id);
                  }}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-ring border-b-2 ${
                    isActive
                      ? 'text-[#1E4D7B] border-[#1E4D7B]'
                      : 'text-[#525A66] border-transparent hover:text-[#14181F]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={handlePrimaryListen}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E4D7B] hover:bg-[#173D61] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-ring"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Oír tónica
          </button>
        </div>

        {/* Compact mobile navigation row */}
        <nav
          className="lg:hidden flex items-center gap-5 px-5 py-2.5 border-t border-[#EAEDF2] overflow-x-auto text-xs font-medium"
          aria-label="Navegación móvil"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  audioEngine.stopAll();
                  setActiveMidiNotes([]);
                  setActiveTab(item.id);
                }}
                className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors ${
                  isActive
                    ? 'text-[#1E4D7B] border-[#1E4D7B]'
                    : 'text-[#525A66] border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-7 md:py-9 flex flex-col gap-7">
        {/* Workspace Toolbar (key & notation controls) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#DFE3EA]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#14181F]">
              {activeTab === 'circulo' && 'Estudio de tonalidades'}
              {activeTab === 'intervalos' && 'Intervalos musicales y consonancia'}
              {activeTab === 'escalas' && 'Escalas y grados tonales'}
              {activeTab === 'acordes' && 'Armonía diatónica y cromática'}
              {activeTab === 'cromatica' && 'Armonía cromática avanzada'}
              {activeTab === 'cadencias' && 'Cadencias y conducción de voces'}
              {activeTab === 'cuestionario' && 'Cuestionarios interactivos'}
            </h1>
            <p className="text-sm text-[#525A66] mt-0.5">
              {activeTab === 'cuestionario'
                ? 'Entrena la lectura en pentagrama y el oído musical en intervalos, tríadas y acordes de séptima.'
                : activeTab === 'intervalos'
                  ? 'Explora intervalos simples y compuestos, su clasificación acústica, enarmonía e inversiones complementarias (regla del 9).'
                  : activeTab === 'cromatica'
                    ? `Dominantes secundarias, sustitutos tritonales, acorde napolitano y sextas aumentadas en ${getKeyLabel(keySig, mode, notation)}.`
                    : `Tonalidad de referencia: ${getKeyLabel(keySig, mode, notation)}.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {activeTab !== 'cuestionario' && activeTab !== 'intervalos' && (
              <div className="flex items-center gap-2">
                <label htmlFor="key-select" className="text-xs text-[#6E7784] whitespace-nowrap">
                  Tonalidad
                </label>
                <select
                  id="key-select"
                  value={`${keySig.id}:${mode}`}
                  onChange={(e) => {
                    const [id, nextMode] = e.target.value.split(':') as [string, Mode];
                    const next = ALL_KEY_SIGNATURES.find((k) => k.id === id);
                    if (next) handleSelectKey(next, nextMode);
                  }}
                  className="bg-white border border-[#DFE3EA] hover:border-[#B8C1CE] rounded-lg px-3 py-1.5 text-xs font-medium text-[#14181F] focus-ring cursor-pointer"
                >
                  <optgroup label="Mayores (15)">
                    {orderedKeys.map((k) => (
                      <option key={`${k.id}:major`} value={`${k.id}:major`}>
                        {formatNoteName(k.majorRoot, notation)} mayor
                        {k.accidentalsCount !== 0 ? ` (${getKeySignatureCountLabel(k)})` : ' (0)'}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Menores (15)">
                    {orderedKeys.map((k) => (
                      <option key={`${k.id}:minor`} value={`${k.id}:minor`}>
                        {formatNoteName(k.minorRoot, notation)} menor
                        {k.accidentalsCount !== 0 ? ` (${getKeySignatureCountLabel(k)})` : ' (0)'}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            )}

            {/* Enharmonic accidental preference (♯ / ♭) */}
            <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg" role="group" aria-label="Enarmonía cromática">
              {([
                { id: 'both', label: '♯ / ♭', title: 'Mostrar sostenidos y bemoles (todas las armaduras)' },
                { id: 'sharps', label: '♯', title: 'Preferir sostenidos (Fa♯, Do♯, Si)' },
                { id: 'flats', label: '♭', title: 'Preferir bemoles (Sol♭, Re♭, Do♭)' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  onClick={() => handleAccidentalDisplayChange(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    accidentalDisplay === opt.id ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Notation toggle (Latina / Anglosajona) */}
            <div className="flex items-center gap-1 p-1 bg-[#EFF1F4] rounded-lg" role="group" aria-label="Sistema de cifrado">
              <button
                type="button"
                onClick={() => setNotation('latin')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  notation === 'latin' ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
                }`}
              >
                Do Re Mi
              </button>
              <button
                type="button"
                onClick={() => setNotation('anglo')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  notation === 'anglo' ? 'bg-white text-[#14181F] shadow-sm' : 'text-[#525A66] hover:text-[#14181F]'
                }`}
              >
                C D E
              </button>
            </div>

            <PWAInstallButton />
          </div>
        </div>

        {/* Active Module Stage */}
        {activeTab === 'circulo' && (
          <CircleView
            keySig={keySig}
            mode={mode}
            notation={notation}
            accidentalDisplay={accidentalDisplay}
            onSelectKey={handleSelectKey}
            onNavigateModule={(tab) => setActiveTab(tab)}
            onActiveNotesChange={handleActiveNotesChange}
          />
        )}

        {activeTab === 'intervalos' && (
          <IntervalsView
            notation={notation}
            accidentalDisplay={accidentalDisplay}
            onActiveNotesChange={handleActiveNotesChange}
          />
        )}

        {activeTab === 'escalas' && (
          <ScalesView
            keySig={keySig}
            scaleType={scaleType}
            notation={notation}
            onScaleTypeChange={handleScaleTypeChange}
            onActiveNotesChange={handleActiveNotesChange}
          />
        )}

        {activeTab === 'acordes' && (
          <ChordsView
            keySig={keySig}
            scaleType={scaleType}
            notation={notation}
            onScaleTypeChange={handleScaleTypeChange}
            onActiveNotesChange={handleActiveNotesChange}
          />
        )}

        {activeTab === 'cromatica' && (
          <ChromaticView
            keySig={keySig}
            mode={mode}
            notation={notation}
            onActiveNotesChange={handleActiveNotesChange}
          />
        )}

        {activeTab === 'cadencias' && (
          <CadencesView
            keySig={keySig}
            notation={notation}
            onActiveNotesChange={handleActiveNotesChange}
          />
        )}

        {activeTab === 'cuestionario' && (
          <QuizView
            notation={notation}
            accidentalDisplay={accidentalDisplay}
            onActiveNotesChange={handleActiveNotesChange}
          />
        )}

        {/* Docked Playable Piano Reference */}
        <section className="bg-white border border-[#DFE3EA] rounded-xl p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[#14181F]">
              Teclado de estudio
            </h2>
            <p className="text-xs text-[#6E7784]">
              {activeTab === 'cuestionario'
                ? 'Pulsa cualquier tecla para escuchar su altura de referencia.'
                : activeTab === 'intervalos'
                  ? `Se resaltan las dos notas del intervalo activo · Enarmonía ${accidentalDisplay === 'both' ? '♯ / ♭' : accidentalDisplay === 'sharps' ? '♯' : '♭'} · Pulsa para tocar`
                  : `Notas sombreadas: ${getKeyLabel(keySig, mode, notation)} · Enarmonía ${accidentalDisplay === 'both' ? '♯ / ♭' : accidentalDisplay === 'sharps' ? '♯' : '♭'} · Pulsa para tocar`}
            </p>
          </div>
          <PianoKeyboard
            highlightPitchClasses={scalePitchClasses}
            activeMidiNotes={activeMidiNotes}
            rootPitchClass={rootPitchClass}
            accentColor={activeAccentColor}
            notation={notation}
            preferFlats={preferFlats}
            accidentalDisplay={accidentalDisplay}
            startMidi={48}
            endMidi={76}
          />
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#DFE3EA] bg-white/70 mt-8">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6E7784]">
          <span>Armonía — Estudio de teoría musical tonal</span>
          <span>Instalable como app · Funciona sin conexión</span>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
