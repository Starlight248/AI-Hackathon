import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Box3, Group, MathUtils, Vector3, type Object3D } from 'three';
import { Box } from 'lucide-react';
import { artifact, disposeObjects, loadArtifact } from '../experiences/models';
import type { Exhibit } from '../types/museum';
import SceneBoundary from './SceneBoundary';

function ArtifactView({ item, animated }: { item: Exhibit; animated: boolean }) {
  const [object, setObject] = useState<Object3D>(() => artifact(item));
  const canvas = useThree(state => state.gl.domElement);
  const motion = useRef<Group>(null);
  const animationTime = useRef(0);
  const orbit = useRef({
    yaw: item.prop === 'skeleton' ? .24 : -.31,
    pitch: item.prop === 'skeleton' ? .56 : .2,
    zoom: 1,
    dragged: false,
  });
  const bounds = useMemo(() => {
    const box = new Box3().setFromObject(object);
    const size = box.getSize(new Vector3());
    return { center: box.getCenter(new Vector3()).negate(), scale: 1 / Math.max(size.x, size.y, size.z) };
  }, [object]);

  useEffect(() => {
    let active = true;
    loadArtifact(item).then(model => { if (active && model) setObject(model); });
    return () => { active = false; };
  }, [item]);
  useEffect(() => () => disposeObjects(object), [object]);
  useEffect(() => {
    canvas.dataset.animate = String(animated);
    canvas.dataset.modelFormat = object.userData.modelFormat ?? 'procedural';
    if (!animated) animationTime.current = 0;
  }, [animated, canvas, object]);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let pointer: PointerEvent | null = null;
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      orbit.current.dragged = true;
      pointer = event;
      canvas.setPointerCapture(event.pointerId);
    }, options);
    canvas.addEventListener('pointermove', event => {
      if (!pointer || pointer.pointerId !== event.pointerId) return;
      orbit.current.yaw -= (event.clientX - pointer.clientX) * .009;
      orbit.current.pitch = MathUtils.clamp(orbit.current.pitch + (event.clientY - pointer.clientY) * .009, -1.14, 1.14);
      pointer = event;
    }, options);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(type, () => { pointer = null; }, options);
    }
    canvas.addEventListener('wheel', event => {
      event.preventDefault();
      orbit.current.zoom = MathUtils.clamp(orbit.current.zoom * (1 + event.deltaY * .001), .65, 1.7);
    }, { ...options, passive: false });
    return () => controller.abort();
  }, [canvas]);

  useFrame(({ camera }, delta) => {
    const angle = orbit.current;
    if (!angle.dragged && !reducedMotion.matches) angle.yaw += Math.min(delta, .05) * .27;
    const distance = 2.55 * angle.zoom;
    camera.position.set(distance * Math.sin(angle.yaw) * Math.cos(angle.pitch),
      distance * Math.sin(angle.pitch), distance * Math.cos(angle.yaw) * Math.cos(angle.pitch));
    camera.lookAt(0, 0, 0);
    if (!motion.current) return;
    const elapsed = animated ? (animationTime.current += delta) : 0;
    motion.current.position.y = item.prop === 'kite' ? Math.sin(elapsed * 2) * .12 : 0;
    motion.current.rotation.set(0, item.prop === 'top' ? elapsed * 10 : 0,
      item.prop === 'kite' ? Math.sin(elapsed * 2) * .14 : item.prop === 'puppet' ? Math.sin(elapsed * 3) * .13 : 0);
  });

  return <>
    <hemisphereLight args={['#f6e5cb', '#6f5068', 2.4]} />
    <directionalLight color="#ffe8be" intensity={3.6} position={[-3, 4, 5]} />
    <directionalLight color="#b5baff" intensity={2.3} position={[2, 2, -4]} />
    <group ref={motion} scale={bounds.scale}>
      <group position={bounds.center}><primitive object={object} /></group>
    </group>
  </>;
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export default function Artifact({ item, animated }: { item: Exhibit; animated: boolean }) {
  const fallback = <div className="object-fallback"><Box size={38} /><span>3D preview needs WebGL</span></div>;
  return <div className="object-viewer" aria-label={'Interactive 3D model of ' + item.name}>
    <div className="object-canvas"><SceneBoundary fallback={fallback}>
      <Canvas dpr={[1, 2]} camera={{ fov: 34, near: .03, far: 30 }}
        onCreated={({ gl }) => { gl.toneMappingExposure = 1.35; }}>
        <ArtifactView key={item.id} item={item} animated={animated} />
      </Canvas>
    </SceneBoundary></div>
  </div>;
}
