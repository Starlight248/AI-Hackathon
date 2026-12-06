import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Box, Mouse, Play, Sparkles, Square, X } from 'lucide-react';
import type { Exhibit } from '../types/museum';
import Artifact from './Artifact';

const animationNames: Record<string, string> = { top: 'Spin the gasing', kite: 'Watch the kite move', puppet: 'Animate the puppet' };

export default function ArtifactPanel({ item, onClose, onAsk }: { item: Exhibit; onClose: () => void; onAsk: (item: Exhibit) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [animated, setAnimated] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);

  return <dialog className="artifact-dialog" ref={dialog} aria-labelledby="exhibit-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="artifact-dialog-inner">
      <button className="icon-button close-button" aria-label="Close exhibit" onClick={onClose}><X size={22} /></button>
      <div className={'object-stage object-' + item.prop}>
        <span className="model-pill"><Box size={15} /> 3D MODEL</span>
        <Artifact item={item} animated={animated} />
        <span className="object-controls"><Mouse size={14} /> Drag to rotate · Scroll to zoom</span>
      </div>
      <div className="artifact-info">
        <p className="eyebrow">{item.theme ?? 'GALLERY ' + item.gallery}</p>
        <h2 id="exhibit-title">{item.name}</h2>
        {item.malay !== item.name && <p className="object-malay">{item.malay}</p>}
        <div className="object-facts"><span><small>PERIOD</small>{item.period}</span><span><small>OBJECT</small>{item.material}</span></div>
        <p className="object-description">{item.description}</p>
        <p className="reconstruction-note">Illustrative 3D reconstruction</p>
        <a className="source-link" href={item.source} target="_blank" rel="noreferrer">View source <ArrowUpRight size={14} /></a>
        <div className="artifact-buttons">
          <button className="button primary" onClick={() => onAsk(item)}><Sparkles size={16} /> Ask about this exhibit</button>
          {animationNames[item.prop] && <button className="button subtle" aria-pressed={animated} onClick={() => setAnimated(!animated)}>
            {animated ? <><Square size={14} /> Stop animation</> : <><Play size={15} /> {animationNames[item.prop]}</>}
          </button>}
        </div>
      </div>
    </div>
  </dialog>;
}
