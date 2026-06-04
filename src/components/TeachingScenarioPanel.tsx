import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Check, ExternalLink, GraduationCap, Map, Route, X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import {
  CLASSROOM_SCENARIOS,
  activeTeachingRoute,
  currentTeachingRoutePortEvidence,
  nextTeachingRoutePortId,
  teachingRouteSourceCards,
  teachingRoutePortNames,
  teachingRouteProgress,
  teachingScenarioSourceCards,
  type TeachingSourceCard,
} from '../utils/teachingScenario';
import { COMMODITY_DEFS } from '../utils/commodities';
import { getWorldPortById } from '../utils/worldPorts';

interface TeachingScenarioPanelProps {
  open: boolean;
  onClose: () => void;
  onOpenWorldMap?: () => void;
  dockOffset?: boolean;
}

const SCENARIO_ID = 'drugs-trust-trade-1612' as const;
type NotebookTab = 'route' | 'sources' | 'notes';

export function TeachingScenarioPanel({ open, onClose, onOpenWorldMap, dockOffset = false }: TeachingScenarioPanelProps) {
  const scenario = useGameStore((s) => s.classroomScenario);
  const currentWorldPortId = useGameStore((s) => s.currentWorldPortId);
  const addClassroomReflection = useGameStore((s) => s.addClassroomReflection);
  const definition = CLASSROOM_SCENARIOS[scenario?.id ?? SCENARIO_ID];
  const activeRoute = scenario ? activeTeachingRoute(definition, scenario) : null;
  const sourceCards = useMemo(
    () => activeRoute ? teachingRouteSourceCards(definition, activeRoute) : teachingScenarioSourceCards(definition).slice(0, 4),
    [activeRoute, definition],
  );
  const [tab, setTab] = useState<NotebookTab>('route');
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(sourceCards[0]?.id ?? null);
  const [noteText, setNoteText] = useState('');
  const selectedSource = sourceCards.find((card) => card.id === selectedSourceId) ?? sourceCards[0] ?? null;

  const saveNote = () => {
    if (!noteText.trim()) return;
    addClassroomReflection(noteText);
    setNoteText('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-testid="classroom-scenario-panel"
          initial={{ opacity: 0, x: -20, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -20, scale: 0.97 }}
          transition={{ duration: 0.22, ease: [0.2, 0.8, 0.25, 1] }}
          style={{
            left: dockOffset
              ? 'clamp(1rem, 42rem, calc(100vw - min(760px, calc(100vw - 2rem)) - 1rem))'
              : 'calc(1rem + var(--sai-left))',
            bottom: 'calc(4.5rem + var(--sai-bottom))',
            width: 'min(760px, calc(100vw - var(--sai-left) - var(--sai-right) - 2rem))',
            maxHeight: 'min(760px, calc(100vh - var(--sai-top) - var(--sai-bottom) - 5.5rem))',
          }}
          className="pointer-events-auto fixed z-30 flex flex-col overflow-hidden rounded-xl border border-[#2f4f5f]/55 bg-[#08111d]/88 shadow-[0_12px_42px_rgba(0,0,0,0.62)] backdrop-blur-xl"
        >
          <header className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
            <div className="flex items-center gap-3">
              <GraduationCap size={16} className="text-cyan-300/90" strokeWidth={1.7} />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-200">Classroom Mode</div>
                <div className="mt-0.5 text-[12px] text-slate-400">{definition.title}</div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition-all hover:bg-white/[0.06] hover:text-slate-300"
              aria-label="Close classroom notebook"
            >
              <X size={13} />
            </button>
          </header>

          {!scenario ? (
            <NoScenario />
          ) : (
            <>
              <div className="border-b border-white/[0.06] px-4 py-3">
                <div className="flex rounded-lg border border-white/[0.07] bg-black/20 p-1">
                  {(['route', 'sources', 'notes'] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTab(key)}
                      className={`min-h-9 flex-1 rounded-md px-3 text-[10px] font-bold uppercase tracking-[0.14em] transition-all ${
                        tab === key ? 'bg-cyan-300/[0.12] text-cyan-100' : 'text-slate-500 hover:bg-white/[0.04] hover:text-slate-300'
                      }`}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                {tab === 'route' && (
                  <RouteTab
                    currentWorldPortId={currentWorldPortId}
                    onOpenWorldMap={onOpenWorldMap}
                  />
                )}
                {tab === 'sources' && (
                  <SourcesTab
                    cards={sourceCards}
                    selectedSource={selectedSource}
                    onSelectSource={setSelectedSourceId}
                  />
                )}
                {tab === 'notes' && (
                  <NotesTab
                    noteText={noteText}
                    setNoteText={setNoteText}
                    saveNote={saveNote}
                  />
                )}
              </div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function NoScenario() {
  return (
    <div data-testid="class-notebook-start" className="px-5 py-5">
      <div className="rounded-lg border border-cyan-300/18 bg-cyan-300/[0.045] p-4">
        <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">Not Started</div>
        <h2 className="mt-2 text-xl font-semibold text-slate-100" style={{ fontFamily: '"Fraunces", serif' }}>
          Choose Classroom Mode from the opening screen.
        </h2>
        <p className="mt-3 max-w-[58ch] text-sm leading-6 text-slate-300">
          This panel does not start or reset a voyage. It is only a notebook for the classroom route once that route is already running.
        </p>
      </div>
    </div>
  );
}

function RouteTab({
  currentWorldPortId,
  onOpenWorldMap,
}: {
  currentWorldPortId: string | null;
  onOpenWorldMap?: () => void;
}) {
  const scenario = useGameStore((s) => s.classroomScenario)!;
  const definition = CLASSROOM_SCENARIOS[scenario.id];
  const activeRoute = activeTeachingRoute(definition, scenario);
  const currentEvidence = currentTeachingRoutePortEvidence(activeRoute, currentWorldPortId);
  const nextPortId = activeRoute ? nextTeachingRoutePortId(activeRoute, currentWorldPortId, scenario.visitedPorts) : null;
  const nextPort = nextPortId ? getWorldPortById(nextPortId) : null;
  const routeProgress = activeRoute ? teachingRouteProgress(scenario, activeRoute) : null;

  if (!activeRoute) {
    return (
      <section className="rounded-lg border border-white/[0.07] bg-black/20 p-4">
        <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Route</div>
        <p className="mt-2 text-sm leading-6 text-slate-300">No classroom route is selected.</p>
      </section>
    );
  }

  return (
    <div data-testid="class-notebook-active" className="space-y-4">
      <section className="rounded-lg border border-cyan-300/18 bg-cyan-300/[0.045] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">Route</div>
            <h2 className="mt-1 text-xl font-semibold text-slate-100" style={{ fontFamily: '"Fraunces", serif' }}>
              {activeRoute.title}
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-slate-400">{activeRoute.subtitle}</p>
          </div>
          <button
            type="button"
            data-testid="route-itinerary-map"
            onClick={onOpenWorldMap}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-teal-300/35 bg-teal-300/[0.07] px-2 text-[9px] font-bold uppercase tracking-[0.12em] text-teal-100 transition-all hover:bg-teal-300/12"
          >
            <Map size={11} /> Map
          </button>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Stat label="Ports" value={routeProgress ? `${routeProgress.visited}/${routeProgress.total}` : scenario.visitedPorts.length} />
          <Stat label="Sources" value={`${scenario.sourceCardIds.length}/${activeRoute.sourceCardIds.length}`} />
          <Stat label="Trades" value={scenario.boughtCommodities.length + scenario.soldCommodities.length} />
        </div>
      </section>

      <section className="rounded-lg border border-white/[0.07] bg-black/20 p-4">
        <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">Current Task</div>
        <p className="mt-2 text-[14px] leading-6 text-slate-200">
          {currentEvidence?.evidenceTask ?? activeRoute.teachingUse}
        </p>
        <p className="mt-3 text-[12px] leading-5 text-slate-400">
          {nextPort ? `Next evidence port: ${nextPort.name}.` : 'Route evidence ports reached.'}
        </p>
        {currentEvidence && (
          <div className="mt-3 flex flex-wrap gap-1">
            {currentEvidence.commodities.map((commodity) => {
              const def = COMMODITY_DEFS[commodity];
              return (
                <span
                  key={commodity}
                  className="rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-[0.1em]"
                  style={{ borderColor: `${def.color}40`, color: def.color }}
                >
                  {commodity}
                </span>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-white/[0.07] bg-black/20 p-4">
        <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-teal-200">
          <Route size={13} /> Evidence Stops
        </div>
        <div className="grid gap-2">
          {activeRoute.portEvidence.map((entry, index) => {
            const portName = getWorldPortById(entry.portId)?.name ?? entry.portId;
            const current = entry.portId === currentWorldPortId;
            const visited = scenario.visitedPorts.includes(portName);
            return (
              <div
                key={entry.portId}
                data-testid="route-itinerary-stop"
                className={`rounded-md border px-3 py-2 ${
                  current
                    ? 'border-amber-300/30 bg-amber-300/[0.06]'
                    : visited
                      ? 'border-emerald-300/22 bg-emerald-300/[0.045]'
                      : 'border-white/[0.06] bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold text-slate-500">{index + 1}</span>
                  <span className="text-[12px] font-semibold text-slate-200">{portName}</span>
                  {(current || visited) && <Check size={12} className={current ? 'text-amber-200' : 'text-emerald-200'} />}
                </div>
                <div className="mt-1 text-[11px] leading-4 text-slate-500">{entry.focus}</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function SourcesTab({
  cards,
  selectedSource,
  onSelectSource,
}: {
  cards: TeachingSourceCard[];
  selectedSource: TeachingSourceCard | null;
  onSelectSource: (id: string) => void;
}) {
  if (!selectedSource) {
    return (
      <div data-testid="class-notebook-sources" className="rounded-lg border border-white/[0.07] bg-black/20 p-4 text-sm text-slate-400">
        No sources assigned to this classroom route.
      </div>
    );
  }

  return (
    <div data-testid="class-notebook-sources" className="grid min-h-[440px] gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">Source Packet</div>
        {cards.map((card) => (
          <SourceListButton
            key={card.id}
            card={card}
            selected={card.id === selectedSource.id}
            onClick={() => onSelectSource(card.id)}
          />
        ))}
      </aside>
      <SourceReader card={selectedSource} />
    </div>
  );
}

function SourceListButton({ card, selected, onClick }: { card: TeachingSourceCard; selected: boolean; onClick: () => void }) {
  const scenario = useGameStore((s) => s.classroomScenario);
  const read = Boolean(scenario?.sourceCardIds.includes(card.id));
  return (
    <button
      type="button"
      data-testid="class-notebook-source"
      onClick={onClick}
      className={`w-full rounded-md border px-3 py-2 text-left transition-all ${
        selected
          ? 'border-cyan-300/35 bg-cyan-300/[0.08]'
          : 'border-white/[0.06] bg-white/[0.03] hover:border-cyan-300/20 hover:bg-cyan-300/[0.04]'
      }`}
    >
      <div className="flex items-start gap-2">
        <BookOpen size={13} className={selected ? 'mt-0.5 text-cyan-200' : 'mt-0.5 text-slate-500'} />
        <div className="min-w-0">
          <div className="text-[12px] font-semibold text-slate-200">{card.title}</div>
          <div className="mt-1 flex flex-wrap gap-1">
            <span className="rounded-full border border-white/[0.08] px-1.5 py-0.5 text-[8px] uppercase tracking-[0.1em] text-slate-500">
              {card.kind}
            </span>
            {read && (
              <span className="rounded-full border border-emerald-300/20 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.1em] text-emerald-100">
                read
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

function SourceReader({ card }: { card: TeachingSourceCard }) {
  const markClassroomSourceUsed = useGameStore((s) => s.markClassroomSourceUsed);
  const scenario = useGameStore((s) => s.classroomScenario);
  const read = Boolean(scenario?.sourceCardIds.includes(card.id));
  const excerpt = card.excerpt ?? card.quote ?? '';
  const [sourceText, setSourceText] = useState('');
  const [sourceTextStatus, setSourceTextStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  useEffect(() => {
    let cancelled = false;
    setSourceText('');
    if (!card.sourceTextUrl) {
      setSourceTextStatus('idle');
      return;
    }

    setSourceTextStatus('loading');
    fetch(card.sourceTextUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Unable to load source text: ${response.status}`);
        return response.text();
      })
      .then((text) => {
        if (cancelled) return;
        setSourceText(text);
        setSourceTextStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setSourceTextStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [card.id, card.sourceTextUrl]);

  return (
    <article data-testid="source-reader" className="rounded-lg border border-white/[0.07] bg-[#050912] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">{card.kind} source</div>
          <h2 className="mt-2 text-2xl font-semibold text-slate-100" style={{ fontFamily: '"Fraunces", serif' }}>
            {card.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => markClassroomSourceUsed(card.id)}
          disabled={read}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-[10px] font-bold uppercase tracking-[0.13em] transition-all ${
            read
              ? 'cursor-default border-emerald-300/22 bg-emerald-300/[0.08] text-emerald-100'
              : 'border-cyan-300/35 bg-cyan-300/[0.08] text-cyan-100 hover:bg-cyan-300/[0.13]'
          }`}
        >
          <Check size={12} /> {read ? 'Read' : 'Mark Read'}
        </button>
      </div>

      <div className="mt-4 rounded-md border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-[12px] leading-5 text-slate-400">
        {card.citation}
      </div>

      {card.context && (
        <section className="mt-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Context</div>
          <p className="mt-2 text-[13px] leading-6 text-slate-300">{card.context}</p>
        </section>
      )}

      {excerpt && (
        <section className="mt-5">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Key Passage</div>
          <blockquote className="mt-2 border-l-2 border-cyan-300/55 pl-4 text-[18px] leading-8 text-slate-100" style={{ fontFamily: '"Fraunces", serif' }}>
            "{excerpt}"
          </blockquote>
          {card.quoteContext && <p className="mt-3 text-[12px] leading-5 text-slate-500">{card.quoteContext}</p>}
        </section>
      )}

      <section className="mt-5">
        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Discussion Question</div>
        <p className="mt-2 text-[14px] leading-6 text-slate-200">{card.analysisQuestion}</p>
      </section>

      {card.url && (
        <a
          href={card.url}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex min-h-9 items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-3 text-[10px] font-bold uppercase tracking-[0.13em] text-slate-300 transition-all hover:border-cyan-300/25 hover:text-cyan-100"
        >
          <ExternalLink size={12} /> Open Full Source
        </a>
      )}

      {card.sourceTextUrl && (
        <section className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Full Source Text</div>
            <a
              href={card.sourceTextUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[9px] font-bold uppercase tracking-[0.12em] text-cyan-200/80 hover:text-cyan-100"
            >
              Open local text
            </a>
          </div>
          <div data-testid="full-source-text" className="mt-2 max-h-[360px] overflow-auto rounded-md border border-white/[0.07] bg-black/35 p-3">
            {sourceTextStatus === 'loading' && (
              <div className="text-[12px] leading-5 text-slate-500">Loading source text...</div>
            )}
            {sourceTextStatus === 'error' && (
              <div className="text-[12px] leading-5 text-amber-200">Unable to load local source text.</div>
            )}
            {sourceTextStatus === 'ready' && (
              <pre className="whitespace-pre-wrap font-mono text-[11px] leading-5 text-slate-300">{sourceText}</pre>
            )}
          </div>
        </section>
      )}
    </article>
  );
}

function NotesTab({
  noteText,
  setNoteText,
  saveNote,
}: {
  noteText: string;
  setNoteText: (value: string) => void;
  saveNote: () => void;
}) {
  const scenario = useGameStore((s) => s.classroomScenario)!;
  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-white/[0.07] bg-black/20 p-4">
        <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">Notes</div>
        <textarea
          data-testid="class-notes-textarea"
          value={noteText}
          onChange={(event) => setNoteText(event.target.value)}
          className="mt-3 min-h-32 w-full resize-none rounded-lg border border-white/[0.08] bg-slate-950/70 p-3 text-sm leading-6 text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/45"
          placeholder="Student observations can go here. Rubrics and grading stay outside the game."
        />
        <button
          type="button"
          onClick={saveNote}
          className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg border border-cyan-300/35 bg-cyan-300/10 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-100 transition-all hover:bg-cyan-300/16"
        >
          <Check size={13} /> Save Note
        </button>
      </section>

      {scenario.reflections.length > 0 && (
        <section className="space-y-2">
          {scenario.reflections.map((note, index) => (
            <div key={`${note}:${index}`} className="rounded-md border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-[12px] leading-5 text-slate-300">
              {note}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2.5 py-1.5">
      <div className="font-mono text-[13px] font-bold text-slate-100">{value}</div>
      <div className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.11em] text-slate-600">{label}</div>
    </div>
  );
}

export default TeachingScenarioPanel;
