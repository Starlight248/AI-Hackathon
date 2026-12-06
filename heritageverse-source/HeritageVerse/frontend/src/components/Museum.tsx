import { useEffect, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ArrowUpRight, Box, Compass, Layers3, Map, Mouse, Sparkles } from 'lucide-react';
import { museumExhibits, museumGalleries } from '../data';
import type { Exhibit, Mode } from '../types/museum';
import { createMuseumScene } from '../experiences/gallery';
import CameraController from './CameraController';
import SceneBoundary from './SceneBoundary';

export type Destination = { area: string; move: number };
type Props = {
  target: Destination; area: string; mode: Mode; blocked: boolean; guideOpen: boolean;
  onArea: (value: string) => void; onTravel: (value: string) => void;
  onSelect: (item: Exhibit) => void; onGuide: () => void; visitedCount: number; chat: React.ReactNode;
};

type MuseumScene = ReturnType<typeof createMuseumScene>;

function MuseumStage({ markers, scene, callbacks }: {
  markers: RefObject<HTMLDivElement | null>;
  scene: RefObject<MuseumScene | null>;
  callbacks: RefObject<Props>;
}) {
  const get = useThree(state => state.get);
  useEffect(() => {
    const controller = createMuseumScene(get(), markers.current!, museumGalleries, museumExhibits, {
      start: callbacks.current.target.area,
      select: (item: Exhibit) => callbacks.current.onSelect(item),
      area: (area: string) => callbacks.current.onArea(area),
      blocked: () => callbacks.current.blocked,
    });
    scene.current = controller;
    return () => { controller.dispose(); scene.current = null; };
  }, [get, callbacks, markers, scene]);
  useFrame(({ size }, delta) => scene.current?.update(delta, size));
  return null;
}

export default function Museum(props: Props) {
  const markers = useRef<HTMLDivElement>(null);
  const scene = useRef<MuseumScene | null>(null);
  const callbacks = useRef(props);
  callbacks.current = props;
  const [fallback, setFallback] = useState(false);
  const [showPlan, setShowPlan] = useState(true);

  useEffect(() => {
    scene.current?.go(props.target.area);
    if (fallback) callbacks.current.onArea(props.target.area);
  }, [props.target, fallback]);

  useEffect(() => {
    if (props.blocked) scene.current?.stopMovement();
  }, [props.blocked]);

  const setKey = (key: string, down: boolean) => scene.current?.setKey(key, down);
  const gallery = museumGalleries.find(item => item.id === props.area);
  const floor = gallery?.floor ?? (props.area === 'upper' ? 2 : 1);
  const inRoom = museumExhibits.filter(item => item.gallery === props.area);

  return <main className="visit-shell" id="main">
    <div className="visit-heading">
      <div>
        <p className="eyebrow"><span className="open-dot" /> VIRTUAL VISIT <span className="micro-separator" /> KUALA LUMPUR</p>
        <h1>{gallery?.name ?? 'Muzium Negara'}</h1>
        <p>{gallery ? 'Gallery ' + gallery.id + ' · ' + gallery.malay : 'Central hall · Level ' + floor}</p>
      </div>
      <div className="visit-status">
        <span><Box size={16} /> {props.visitedCount} of {museumExhibits.length} explored</span>
        <button className="button subtle" onClick={props.onGuide}><Sparkles size={17} /> {props.mode === 'guided' ? 'Your guide' : 'Ask the guide'}</button>
      </div>
    </div>
    <div className={'visit-grid' + (props.guideOpen ? ' guide-is-open' : '')}>
      <section className="scene-card" aria-label="Muzium Negara exhibit hall">
        <div className="stage">
          {!fallback && <div className="stage-canvas"><SceneBoundary onFailure={() => setFallback(true)}>
            <Canvas frameloop="demand" dpr={[1, 1.65]} camera={{ fov: 62, near: .05, far: 70 }}
              onCreated={({ gl }) => { gl.toneMappingExposure = 1.19; }}>
              <MuseumStage markers={markers} scene={scene} callbacks={callbacks} />
            </Canvas>
          </SceneBoundary></div>}
          <div className="marker-layer" ref={markers}></div>
          {fallback && <div className="scene-fallback">
            <img src="/assets/museum-atrium.webp" alt="Inside Muzium Negara" />
            <div><h2>Gallery directory</h2><p>3D needs WebGL. Select a gallery below to read its exhibit notes.</p>
              {inRoom.map(item => <button className="button white" key={item.id} onClick={() => props.onSelect(item)}>{item.name}</button>)}
            </div>
          </div>}
          <div className="stage-top">
            <span className="glass-label"><Layers3 size={15} /> LEVEL {floor}</span>
            <button className="glass-button" aria-expanded={showPlan} onClick={() => setShowPlan(!showPlan)}><Map size={16} /> <span>Floor plan</span></button>
          </div>
          {showPlan && <div className="floor-plan">
            <div className="floor-plan-header"><span>FLOOR PLAN</span>
              <div aria-label="Choose floor">
                {[1, 2].map(level => <button key={level} aria-pressed={floor === level} onClick={() => props.onTravel(level === 1 ? 'lobby' : 'upper')}>{level}</button>)}
              </div>
            </div>
            <div className="plan-rooms">
              <button aria-pressed={props.area === (floor === 1 ? 'A' : 'C')} aria-label={'Go to Gallery ' + (floor === 1 ? 'A' : 'C')} onClick={() => props.onTravel(floor === 1 ? 'A' : 'C')}>{floor === 1 ? 'A' : 'C'}</button>
              <button aria-pressed={props.area === 'lobby' || props.area === 'upper'} aria-label="Go to central hall" onClick={() => props.onTravel(floor === 1 ? 'lobby' : 'upper')}><Compass size={16} /></button>
              <button aria-pressed={props.area === (floor === 1 ? 'B' : 'D')} aria-label={'Go to Gallery ' + (floor === 1 ? 'B' : 'D')} onClick={() => props.onTravel(floor === 1 ? 'B' : 'D')}>{floor === 1 ? 'B' : 'D'}</button>
            </div>
          </div>}
          {!fallback && <CameraController setKey={setKey} />}
          {!fallback && inRoom.length === 0 && <div className="lobby-hint"><Mouse size={16} /> Walk into a wing or choose a gallery below.</div>}
        </div>
        <div className="gallery-directory" aria-label="Gallery directory">
          {museumGalleries.map(item => <button key={item.id} aria-current={props.area === item.id ? 'location' : undefined} onClick={() => props.onTravel(item.id)}>
            <span className="gallery-letter" style={{ '--gallery-color': item.color } as React.CSSProperties}>{item.id}</span>
            <span><strong>{item.name}</strong><small>Level {item.floor}</small></span>
          </button>)}
        </div>
      </section>
      <div className="visit-chat" hidden={!props.guideOpen}>{props.chat}</div>
      {!props.guideOpen && <aside className="room-details">
        <div className="room-note"><span className="icon-tile"><Compass size={20} /></span>
          <div><p className="eyebrow">{gallery ? 'IN THIS GALLERY' : 'START EXPLORING'}</p>
            <h2>{gallery?.name ?? 'Central hall'}</h2>
            <p>{gallery?.intro ?? 'The two wings are connected through this hall. Pick a gallery to start exploring.'}</p>
          </div>
        </div>
        {inRoom.length > 0 && <div className="room-objects">
          <p className="eyebrow">EXHIBITS</p>
          {inRoom.map(item => <button key={item.id} onClick={() => props.onSelect(item)}><Box size={17} /><span>{item.name}</span><ArrowUpRight size={15} aria-hidden="true" /></button>)}
        </div>}
      </aside>}
    </div>
  </main>;
}
