import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, Landmark, MapPin, Sparkles, X } from 'lucide-react';
import { museumGalleries } from './data';
import MalaysiaMap from './components/MalaysiaMap';
import MuseumIntroduction from './components/MuseumIntroduction';
import MuseumVisitTransition from './components/MuseumVisitTransition';
import ChatPanel from './components/ChatPanel';
import type { Destination } from './components/Museum';
import type { Exhibit, Mode } from './types/museum';

const Museum = lazy(() => import('./components/Museum'));
const ArtifactPanel = lazy(() => import('./components/ArtifactPanel'));
const introductionHash = '#muzium-negara';
const visitChoicesEnabled = import.meta.env.VITE_MUSEUM_VISIT_CHOICES === 'true';

function Brand() {
  return <><span className="brand-emblem"><Landmark size={20} strokeWidth={1.85} /></span><span>Heritage<span className="brand-accent">Verse</span></span></>;
}

function VisitMode({ onClose, onStart }: { onClose: () => void; onStart: (mode: Mode) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="visit-dialog" aria-labelledby="visit-title" onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="visit-dialog-inner">
      <div className="visit-dialog-photo">
        <img src="/assets/museum-front.webp" alt="Muzium Negara" />
        <button className="icon-button close-button" aria-label="Close visit options" onClick={onClose}><X size={21} /></button>
        <div><p><MapPin size={14} /> KUALA LUMPUR</p><h2 id="visit-title">Muzium Negara</h2></div>
      </div>
      <div className="visit-options">
        <h3>How would you like to explore?</h3>
        <button onClick={() => onStart('guided')}><span className="icon-tile"><Sparkles size={21} /></span>
          <span><strong>With guidance</strong><small>Get gallery introductions and ask an AI guide as you go.</small></span><ArrowRight size={21} />
        </button>
        <button onClick={() => onStart('free')}><span className="icon-tile"><Compass size={22} /></span>
          <span><strong>Free exploration</strong><small>Walk at your own pace and open exhibits that catch your eye.</small></span><ArrowRight size={21} />
        </button>
      </div>
    </div>
  </dialog>;
}

export default function App() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [showIntroduction, setShowIntroduction] = useState(() => location.hash === introductionHash);
  const [arrivalOrigin, setArrivalOrigin] = useState('center');
  const [playingVisit, setPlayingVisit] = useState(false);
  const lastVisit = useRef<HTMLButtonElement>(null);
  const lastPin = useRef<HTMLButtonElement>(null);
  const [area, setArea] = useState('lobby');
  const [target, setTarget] = useState<Destination>({ area: 'lobby', move: 0 });
  const [guideOpen, setGuideOpen] = useState(false);
  const [detail, setDetail] = useState<Exhibit>();
  const [currentExhibit, setCurrentExhibit] = useState<Exhibit>();
  const [visited, setVisited] = useState<string[]>([]);
  const [request, setRequest] = useState<{ id: number; item: Exhibit }>();
  const serial = useRef(0);
  const areaRef = useRef('lobby');

  function returnToMap() {
    if (location.hash !== introductionHash) return;
    if (history.state?.museumIntroduction) {
      history.back();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      setShowIntroduction(false);
      setPlayingVisit(false);
      requestAnimationFrame(() => lastPin.current?.focus({ preventScroll: true }));
    }
  }

  useEffect(() => {
    const syncView = () => {
      const active = location.hash === introductionHash;
      setShowIntroduction(active);
      if (!active) {
        setPlayingVisit(false);
        requestAnimationFrame(() => lastPin.current?.focus({ preventScroll: true }));
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) returnToMap();
    };
    window.addEventListener('popstate', syncView);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('popstate', syncView);
      window.removeEventListener('keydown', escape);
    };
  }, []);

  function openMuseum(pin: HTMLButtonElement) {
    if (visitChoicesEnabled) {
      setChoosing(true);
      return;
    }
    const { left, top, width, height } = pin.getBoundingClientRect();
    lastPin.current = pin;
    setArrivalOrigin(`${left + width / 2}px ${top + height * .65}px`);
    if (location.hash !== introductionHash) history.pushState({ museumIntroduction: true }, '', introductionHash);
    setShowIntroduction(true);
  }

  const start = (next: Mode) => {
    setChoosing(false);
    setMode(next);
    setArea('lobby');
    areaRef.current = 'lobby';
    setTarget({ area: 'lobby', move: ++serial.current });
    setGuideOpen(next === 'guided');
    setCurrentExhibit(undefined);
    setRequest(undefined);
    setVisited([]);
    window.scrollTo(0, 0);
  };
  const goHome = () => {
    setMode(null);
    setGuideOpen(false);
    setDetail(undefined);
    setRequest(undefined);
    setCurrentExhibit(undefined);
    history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0);
  };
  const select = (item: Exhibit) => {
    setDetail(item);
    setCurrentExhibit(item);
    if (mode) setVisited(previous => previous.includes(item.id) ? previous : [...previous, item.id]);
  };
  const travel = (value: string) => setTarget({ area: value, move: ++serial.current });
  const changeArea = (value: string) => {
    if (areaRef.current !== value) setCurrentExhibit(undefined);
    areaRef.current = value;
    setArea(value);
  };

  const gallery = museumGalleries.find(item => item.id === area);
  const chat = <ChatPanel currentExhibit={currentExhibit} currentGallery={mode ? gallery : undefined} guided={mode === 'guided'}
    request={request} onTravel={mode ? travel : undefined} onClose={() => setGuideOpen(false)} />;

  return <>
    {mode ? <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="/" onClick={event => { event.preventDefault(); goHome(); }} aria-label="Return to map"><Brand /></a>
          <button className="back-link" onClick={goHome}><ArrowLeft size={17} /> Back to map</button>
          <button className="button header-guide" onClick={() => setGuideOpen(!guideOpen)} aria-expanded={guideOpen}><Sparkles size={17} /><span>AI Museum Guide</span></button>
        </div>
      </header>
      <Suspense fallback={<main className="visit-shell"><p role="status">Opening the museum…</p></main>}>
        <Museum area={area} target={target} mode={mode} blocked={Boolean(detail)} guideOpen={guideOpen} chat={chat}
          onArea={changeArea} onTravel={travel} onSelect={select} onGuide={() => setGuideOpen(!guideOpen)} visitedCount={visited.length} />
      </Suspense>
    </> : <>
      <div className="museum-atlas-arrival" data-arriving={showIntroduction} inert={showIntroduction}
        style={{ '--arrival-origin': arrivalOrigin } as React.CSSProperties}>
        <MalaysiaMap onVisit={openMuseum} />
      </div>
      <MuseumIntroduction active={showIntroduction} playingVisit={playingVisit} onBack={returnToMap} onVisit={trigger => {
        lastVisit.current = trigger;
        setPlayingVisit(true);
      }} />
      {playingVisit && <MuseumVisitTransition onComplete={() => {
        const visitUrl = import.meta.env.MODE === 'pages' ? `${import.meta.env.BASE_URL}museum/` :
          import.meta.env.VITE_MUSEUM_LOBBY_URL ?? (import.meta.env.DEV ? 'http://127.0.0.1:4173/museum' : '/museum');
        window.location.assign(visitUrl);
      }} onFinished={() => {
        setPlayingVisit(false);
        requestAnimationFrame(() => lastVisit.current?.focus({ preventScroll: true }));
      }} />}
    </>}
    {choosing && <VisitMode onClose={() => setChoosing(false)} onStart={start} />}
    {detail && <Suspense fallback={null}><ArtifactPanel key={detail.id} item={detail} onClose={() => setDetail(undefined)} onAsk={item => {
      setDetail(undefined);
      setGuideOpen(true);
      setRequest({ id: ++serial.current, item });
    }} /></Suspense>}
  </>;
}
