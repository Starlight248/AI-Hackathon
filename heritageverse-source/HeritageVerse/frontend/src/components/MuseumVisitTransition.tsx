import { useEffect, useRef, useState } from 'react';
import './museum-visit-transition.css';

type Props = {
  onComplete?: (signal: AbortSignal) => void | Promise<void>;
  onFinished: () => void;
};

export default function MuseumVisitTransition({ onComplete, onFinished }: Props) {
  const [phase, setPhase] = useState<'approach' | 'covered' | 'reveal'>('approach');
  const handoff = useRef(onComplete);
  handoff.current = onComplete;

  useEffect(() => {
    if (phase !== 'covered') return;
    const controller = new AbortController();
    let settled = false;

    async function reveal() {
      try {
        await handoff.current?.(controller.signal);
      } catch (error) {
        if (!controller.signal.aborted) console.error('Museum visit handoff failed.', error);
      } finally {
        settled = true;
        if (!controller.signal.aborted) setPhase('reveal');
      }
    }

    void reveal();
    return () => { if (!settled) controller.abort(); };
  }, [phase]);

  return <div className="museum-visit-motion" data-phase={phase} role="status" aria-label="Entering Muzium Negara"
    onAnimationEnd={event => {
      if (event.target !== event.currentTarget) return;
      if (event.animationName === 'visit-cover') setPhase('covered');
      else if (event.animationName === 'visit-reveal') onFinished();
    }}>
    <img src={`${import.meta.env.BASE_URL}assets/muzium-negara-entrance.webp`} alt="" draggable={false} />
  </div>;
}
