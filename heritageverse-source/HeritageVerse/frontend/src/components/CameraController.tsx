import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Move, Mouse } from 'lucide-react';

const directions = [
  { key: 'arrowup', name: 'Move forward', Icon: ArrowUp },
  { key: 'arrowleft', name: 'Turn left', Icon: ArrowLeft },
  { key: 'arrowdown', name: 'Move backward', Icon: ArrowDown },
  { key: 'arrowright', name: 'Turn right', Icon: ArrowRight },
];

export default function CameraController({ setKey }: { setKey: (key: string, down: boolean) => void }) {
  return <>
    <div className="camera-keys"><span><Move size={15} /> <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move</span>
      <span><Mouse size={15} /> Drag to look</span><span><kbd>E</kbd> Inspect exhibit</span></div>
    <div className="touch-keys" aria-label="Movement controls">
      {directions.map(({ key, name, Icon }) => <button key={key} className={key} aria-label={name}
        onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setKey(key, true); }}
        onLostPointerCapture={() => setKey(key, false)} onPointerUp={() => setKey(key, false)}
        onPointerCancel={() => setKey(key, false)}><Icon size={21} /></button>)}
    </div>
  </>;
}
