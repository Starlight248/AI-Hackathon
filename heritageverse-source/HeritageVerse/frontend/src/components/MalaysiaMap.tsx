import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { museumSites } from '../map/museumSites';
import './malaysia-map.css';

const mainMuseum = 'muzium-negara';
const start = { longitude: 109.5, latitude: 3.5, zoom: 1 };
const maxZoom = 10;
const boundsWide = { west: 92, east: 127, south: -7, north: 14 };
const boundsTall = { west: 92, east: 127, south: -31, north: 36 };

type Camera = typeof start;
type Size = { width: number; height: number };
type Coordinate = { longitude: number; latitude: number };
type Pin = typeof museumSites[number] & { x: number; y: number };

const geography = [
  ['Laut China Selatan', 110.1, 7.9, 'sea'],
  ['Laut Andaman', 97.2, 7.4, 'sea'],
  ['Laut Sulu', 120.7, 8.7, 'sea'],
  ['Laut Jawa', 111.2, -3.5, 'sea'],
  ['Selat Melaka', 99.1, 2.5, 'strait'],
  ['Semenanjung Malaysia', 103.1, 2.3, 'peninsula'],
  ['Sarawak', 113.5, 2.85, 'state'],
  ['Sabah', 117.2, 5.45, 'state'],
  ['Brunei', 115.1, 4.7, 'other'],
  ['Kalimantan', 114.5, -.72, 'region'],
  ['Sumatera', 101.0, -.8, 'region'],
  ['Thailand', 101.15, 9.0, 'region'],
  ['Vietnam', 106.05, 10.25, 'region'],
  ['Singapura', 104.12, .6, 'other'],
  ['Pulau Tioman', 104.7, 2.98, 'detail'],
  ['Kuala Terengganu', 103.6, 5.5, 'detail'],
  ['Kuching', 109.85, 1.05, 'detail'],
  ['Kota Kinabalu', 116.75, 6.3, 'detail'],
] as const;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function mapView(size: Size) {
  const tall = size.width / Math.max(1, size.height) < 1.18;
  const bounds = tall ? boundsTall : boundsWide;
  // Constrain the opening to the whole country on both narrow and wide screens.
  const pixels = tall ? Math.max(size.width / 22.8, size.height / 64) : Math.max(size.width / 26, size.height / 14.6);
  return { tall, pixels, bounds };
}

function limitCamera(camera: Camera, size: Size): Camera {
  const { pixels, bounds } = mapView(size);
  const scale = pixels * camera.zoom;
  if (!scale) return camera;
  const halfWidth = Math.min(size.width / (2 * scale), (bounds.east - bounds.west) / 2);
  const halfHeight = Math.min(size.height / (2 * scale), (bounds.north - bounds.south) / 2);
  return {
    zoom: camera.zoom,
    longitude: clamp(camera.longitude, bounds.west + halfWidth, bounds.east - halfWidth),
    latitude: clamp(camera.latitude, bounds.south + halfHeight, bounds.north - halfHeight),
  };
}

function zoomAt(camera: Camera, size: Size, factor: number, x: number, y: number) {
  const { pixels } = mapView(size);
  const zoom = clamp(camera.zoom * factor, 1, maxZoom);
  if (!pixels || zoom === camera.zoom) return camera;
  const shift = 1 / (pixels * camera.zoom) - 1 / (pixels * zoom);
  return limitCamera({
    zoom, longitude: camera.longitude + (x - size.width / 2) * shift,
    latitude: camera.latitude - (y - size.height / 2) * shift,
  }, size);
}

export default function MalaysiaMap({ onVisit }: { onVisit: (pin: HTMLButtonElement) => void }) {
  const surface = useRef<HTMLElement>(null);
  const contact = useRef(new Map<number, { x: number; y: number }>());
  const tap = useRef<{ x: number; y: number } | null>(null);
  const [moving, setMoving] = useState(false);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [camera, setCamera] = useState<Camera>(start);
  const [selection, setSelection] = useState<Pin[]>();
  const { bounds, pixels, tall } = mapView(size);
  const scale = pixels * camera.zoom;
  const screens = (point: Coordinate) => ({
    x: size.width / 2 + (point.longitude - camera.longitude) * scale,
    y: size.height / 2 - (point.latitude - camera.latitude) * scale,
  });

  useEffect(() => {
    const host = surface.current!;
    const resize = new ResizeObserver(() => {
      const next = { width: host.clientWidth, height: host.clientHeight };
      setSize(next);
      setCamera(previous => limitCamera(previous, next));
    });
    resize.observe(host);
    return () => resize.disconnect();
  }, []);

  useEffect(() => {
    const host = surface.current!;
    const wheel = (event: WheelEvent) => {
      if ((event.target as Element).closest('.atlas-note')) return;
      event.preventDefault();
      const box = host.getBoundingClientRect();
      const amount = event.deltaY * (event.deltaMode === 0 ? 1 : 18);
      setCamera(previous => zoomAt(previous, size, Math.exp(-clamp(amount, -240, 240) * .0026),
        event.clientX - box.left, event.clientY - box.top));
    };
    host.addEventListener('wheel', wheel, { passive: false });
    return () => host.removeEventListener('wheel', wheel);
  }, [size]);

  function pointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0 || (event.target as Element).closest('button,.atlas-note')) return;
    const point = { x: event.clientX, y: event.clientY };
    contact.current.set(event.pointerId, point);
    tap.current = contact.current.size === 1 ? point : null;
    surface.current!.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: ReactPointerEvent<HTMLElement>) {
    const previous = contact.current.get(event.pointerId);
    if (!previous || !scale) return;
    const current = { x: event.clientX, y: event.clientY };
    const multi = [...contact.current.entries()].find(([id]) => id !== event.pointerId)?.[1];
    contact.current.set(event.pointerId, current);
    if (tap.current && Math.hypot(current.x - tap.current.x, current.y - tap.current.y) > 4) tap.current = null;
    if (!tap.current) setMoving(true);
    if (multi) {
      const distance = Math.hypot(current.x - multi.x, current.y - multi.y);
      const last = Math.hypot(previous.x - multi.x, previous.y - multi.y);
      const rect = event.currentTarget.getBoundingClientRect();
      if (last > 5) setCamera(view => zoomAt(view, size, distance / last,
        (current.x + multi.x) / 2 - rect.left, (current.y + multi.y) / 2 - rect.top));
    } else {
      setCamera(view => limitCamera({
        ...view, longitude: view.longitude - (current.x - previous.x) / (pixels * view.zoom),
        latitude: view.latitude + (current.y - previous.y) / (pixels * view.zoom),
      }, size));
    }
  }

  function pointerEnd(event: ReactPointerEvent<HTMLElement>) {
    if (!contact.current.delete(event.pointerId)) return;
    if (event.type === 'pointerup' && tap.current) setSelection(undefined);
    if (contact.current.size === 0) setMoving(false);
    tap.current = null;
  }

  const visible = scale ? museumSites.map(site => ({ ...site, ...screens(site) }))
    .filter(site => site.x >= 14 && site.x <= size.width - 14 && site.y >= 31 && site.y <= size.height - 10) : [];
  const groups: Pin[][] = [];
  const pinRadius = tall ? 28 : 32;
  for (const pin of visible) {
    const group = groups.find(items => items[0].id !== mainMuseum && pin.id !== mainMuseum
      && Math.hypot(pin.x - items[0].x, pin.y - items[0].y) < pinRadius);
    if (group) group.push(pin);
    else groups.push([pin]);
  }
  const national = visible.find(pin => pin.id === mainMuseum);
  function pinPosition(pin: Pin) {
    if (national && pin.id !== mainMuseum && Math.abs(pin.x - national.x) < 36 && Math.abs(pin.y - national.y) < 34) {
      const side = pin.x < national.x - 2 ? -1 : 1;
      return { x: national.x + 38 * side, y: pin.y };
    }
    return pin;
  }
  const anchor = selection && visible.find(pin => pin.id === selection[0].id);
  const notePosition = anchor && pinPosition(anchor);
  const topLeft = screens({ longitude: bounds.west, latitude: bounds.north });

  return <main className={'malaysia-atlas' + (moving ? ' is-panning' : '')} id="main" ref={surface}
    tabIndex={0} aria-label="Map of museums across Malaysia" aria-describedby="atlas-instructions"
    onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
    onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
    onKeyDown={event => {
      if (event.key === 'Escape') { setSelection(undefined); return; }
      if (event.target !== event.currentTarget || !scale) return;
      const delta: Record<string, [number, number]> = { ArrowLeft: [-45, 0], ArrowRight: [45, 0], ArrowUp: [0, 45], ArrowDown: [0, -45] };
      if (delta[event.key]) {
        event.preventDefault();
        const [x, y] = delta[event.key];
        setCamera(view => limitCamera({ ...view, longitude: view.longitude + x / scale, latitude: view.latitude + y / scale }, size));
      } else if (['+', '=', '-', '−'].includes(event.key)) {
        event.preventDefault();
        setCamera(view => zoomAt(view, size, ['-', '−'].includes(event.key) ? .8 : 1.25, size.width / 2, size.height / 2));
      } else if (event.key === 'Home') {
        event.preventDefault();
        setCamera(limitCamera(start, size));
      }
    }}>
    <span className="sr-only" id="atlas-instructions">Drag or use arrow keys to move. Scroll, pinch or use plus and minus to zoom. Select a pin to open a museum.</span>
    {scale > 0 && <>
      <img className="atlas-sheet" src={`${import.meta.env.BASE_URL}assets/${tall ? 'malaysia-atlas-portrait.webp' : 'malaysia-atlas.webp'}`}
        style={{ left: topLeft.x, top: topLeft.y, width: (bounds.east - bounds.west) * scale, height: (bounds.north - bounds.south) * scale }}
        alt="" draggable={false} fetchPriority="high" />
      {geography.filter(([, , , kind]) => kind !== 'detail' || camera.zoom > 1.9).map(([name, longitude, latitude, kind]) => {
        const { x, y } = screens({ longitude, latitude });
        const margin = Math.min(90, name.length * (tall ? 3.3 : 5.3)) + 9;
        if (x < margin || x >= size.width - margin || y < 26 || y > size.height - 26) return null;
        return <span aria-hidden="true" className={'atlas-label atlas-' + kind} key={name} style={{ left: x, top: y }}>{name}</span>;
      })}
      {!tall && camera.zoom < 1.5 && <div aria-hidden="true" className="atlas-compass" style={{
        left: screens({ longitude: 106.9, latitude: -1.8 }).x, top: screens({ longitude: 106.9, latitude: -1.8 }).y,
      }}><span>N</span><i /><b /></div>}
    </>}
    <div className="atlas-edge" aria-hidden="true" />
    <div className="atlas-pins" aria-label="Museum locations">
      {groups.map(group => {
        const pin = group[0];
        const isNational = pin.id === mainMuseum;
        const position = pinPosition(pin);
        const key = group.map(site => site.id).join(',');
        const chosen = selection?.map(site => site.id).join(',') === key;
        return <button type="button" key={key}
          className={'atlas-pin' + (isNational ? ' main-museum' : '') + (group.length > 1 ? ' atlas-cluster' : '')}
          data-site={pin.id} aria-pressed={isNational ? undefined : chosen}
          aria-label={group.length > 1 ? `${group.length} museums: ${group.map(site => site.name).join(', ')}` : pin.name}
          style={{ left: position.x, top: position.y }}
          onClick={event => {
            if (isNational) { setSelection(undefined); onVisit(event.currentTarget); }
            else setSelection(chosen ? undefined : group);
          }}>
          <i className="atlas-pin-shadow" /><i className="atlas-pin-head" />
          {group.length > 1 && <span className="atlas-pin-count">{group.length}</span>}
          {isNational && <span className={'atlas-pin-name' + (pin.x < 145 ? ' label-right' : '')}>{pin.name}</span>}
        </button>;
      })}
    </div>
    {anchor && notePosition && selection && <div className="atlas-note" style={{
      left: clamp(notePosition.x, 111, Math.max(111, size.width - 111)),
      top: notePosition.y > 146 ? notePosition.y - 28 : notePosition.y + 12,
    }} data-below={notePosition.y <= 146}>
      {selection.length === 1 ? <><strong>{anchor.name}</strong><small>{anchor.region}</small></> :
        <ul>{selection.map(site => <li key={site.id}><button type="button" onClick={() => {
          setSelection([site]);
          setCamera(view => limitCamera({ longitude: site.longitude, latitude: site.latitude + .5, zoom: Math.max(view.zoom, 2.7) }, size));
        }}>{site.name}<small>{site.region}</small></button></li>)}</ul>}
    </div>}
  </main>;
}
