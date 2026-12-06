import * as T from 'three';
import { artifact, block, disposeObjects, loadArtifact, mesh } from './models.js';

const eyeHeight = 1.68;
const centerByGallery = { A: -13, B: 13, C: -13, D: 13 };
const standard = (color, roughness = .90) => new T.MeshStandardMaterial({ color, roughness });

function label(text, caption, color = '#efe4ce', captionColor = '#d8af83') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = captionColor;
  context.font = '600 26px sans-serif';
  context.letterSpacing = '6px';
  context.fillText(caption.toUpperCase(), 26, 60);
  context.letterSpacing = '0px';
  context.fillStyle = color;
  context.font = '92px Georgia';
  context.fillText(text, 20, 172, 980);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide });
}

function tileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#9e8774';
  ctx.fillRect(0,0,256,256);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const shade = 186 + ((row * 34 + col * 17) % 15);
      ctx.fillStyle = 'rgb(' + shade + ',' + (shade-16) + ',' + (shade-34) + ')';
      ctx.fillRect(col*64+1,row*64+1,62,62);
    }
  }
  let noise = 1248;
  for (let i=0;i<6500;i+=1) {
    noise = (Math.imul(48271, noise) + 1) >>> 0;
    ctx.fillStyle = i%2 ? '#fff1dd13' : '#26202013';
    ctx.fillRect(noise%256,(noise>>>8)%256,2+(noise>>>16)%4,1);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(12,4);
  map.anisotropy = 8;
  return map;
}

function contactShadow() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createRadialGradient(48,48,6,48,48,47);
  gradient.addColorStop(0,'#210f0c70');
  gradient.addColorStop(.65,'#210f0c33');
  gradient.addColorStop(1,'#210f0c00');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  return new T.MeshBasicMaterial({ map:new T.CanvasTexture(canvas), transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2 });
}

const walkable = ({x,z}, cases) => {
  if (x < -21.65 || x > 21.65 || z < -6.67 || z > 6.67) return false;
  if (Math.abs(Math.abs(x) - 5.3) < .32 && Math.abs(z) > 1.8) return false;
  return !cases.some(item => Math.abs(item.x-x) < item.width/2+.28 && Math.abs(item.z-z) < item.depth/2+.28);
};

export function createMuseumScene({ gl, scene, camera, invalidate }, markerLayer, galleries, exhibits, events) {
  const canvas = gl.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label','First-person museum. Use W A S D to walk, arrow keys to look and E to open an exhibit.');
  const keys = new Set();
  const controller = new AbortController();
  const listen = (target,name,fn) => target.addEventListener(name,fn,{signal:controller.signal});
  const vector = new T.Vector3();
  const ray = new T.Raycaster();
  ray.far = 16;
  let floor, cases, currentArea, pointer, nearest, yaw = 0, pitch = -.03;
  let dirty = true, lastWidth = 0, lastHeight = 0;
  const markDirty = () => { dirty = true; invalidate(); };
  const roll = new T.Euler(0,0,0,'YXZ');
  const temp = new T.Vector3();

  function build(newFloor) {
    disposeObjects(scene);
    scene.clear();
    floor=newFloor;cases=[];
    markerLayer.replaceChildren();
    scene.background = new T.Color('#2c221f');
    scene.fog = new T.Fog('#3d3030', 25, 49);
    scene.add(new T.HemisphereLight('#fff0db','#706078',1.9));
    const wash = new T.DirectionalLight('#ffedce',2.15);
    wash.position.set(3,8,11); scene.add(wash);

    const wood=standard('#513932');
    const stone=standard('#bfac94');
    const trim=standard('#78604f');
    const plaster=standard('#decdb4');
    const dark=standard('#30292b');
    const labelGlow=new T.MeshBasicMaterial({color:'#fce5b4'});
    const windowLight=new T.MeshBasicMaterial({color:'#e5cc9b'});
    const baseFloor=standard('#c5ad93');
    baseFloor.map=tileTexture();
    const floorMesh=mesh(scene,new T.PlaneGeometry(44,14),baseFloor,0,0,0);
    floorMesh.rotation.x=-Math.PI/2;
    const shadow=contactShadow();

    block(scene,plaster,44,.22,14,0,5.12,0);
    block(scene,stone,44,5.1,.22,0,2.55,7);
    block(scene,plaster,.22,5.1,14,-22,2.55,0);
    block(scene,plaster,.22,5.1,14,22,2.55,0);
    block(scene,stone,44,5.1,.22,0,2.55,-7);
    for(const x of [-5.3,5.3]) {
      for(const z of [-4.54,4.54]) block(scene,stone,.25,5.1,4.92,x,2.55,z);
      for(const z of [-2.05,2.05]) block(scene,wood,.37,5.1,.38,x,2.55,z);
      block(scene,wood,.37,.35,4.2,x,3.60,0);
      block(scene,wood,.45,1.12,4.1,x,4.52,0);
    }
    block(scene,wood,10.4,3.5,.06,0,1.85,-6.84);
    for(let i=-9;i<=9;i+=1) {
      block(scene,windowLight,.16,2.44,.05,i*.40,2.67,-6.76);
      for(let row=0;row<4;row+=1) {
        const lattice=block(scene,trim,.21,.21,.07,i*.40,1.70+row*.62,-6.70);
        lattice.rotation.z=Math.PI/4;
      }
    }
    mesh(scene,new T.PlaneGeometry(7.8,1.95),label('Muzium Negara','National Museum · Kuala Lumpur'),0,3.67,-6.6);
    const lobbyDesk=block(scene,wood,3.3,1.08,1.0,0,.54,-4.46);
    block(scene,stone,3.5,.08,1.13,0,1.12,-4.46);
    const deskText=label('Visitor information','Level ' + floor);
    mesh(scene,new T.PlaneGeometry(2.5,.625),deskText,0,.57,-3.95);
    cases.push({x:lobbyDesk.position.x,z:lobbyDesk.position.z,width:3.3,depth:1.0});

    for (const gallery of galleries.filter(item => item.floor === floor)) {
      const center = centerByGallery[gallery.id];
      const accent=standard(gallery.theme);
      block(scene,accent,16.25,4.96,.14,center,2.5,-6.83);
      block(scene,wood,16.3,.24,.2,center,.13,-6.69);
      block(scene,trim,16.27,.09,.17,center,3.90,-6.68);
      mesh(scene,new T.PlaneGeometry(8.6,2.15),label(gallery.name,'Gallery '+gallery.id+'  /  '+gallery.malay),center,3.05,-6.71);
      for(let i=0;i<8;i+=1) {
        const x=center-7.5+i*2.15;
        block(scene,wood,.13,1.2,.14,x,4.4,-6.67);
        block(scene,wood,.13,1.58,.13,x,4.23,6.83);
      }
      for (const z of [-3.5,2.0]) {
        block(scene,dark,13.1,.075,.12,center,4.85,z);
        for (const x of [-5,-2,0,2,5].map(offset => center+offset)) {
          mesh(scene,new T.CylinderGeometry(.07,.12,.22,10),dark,x,4.73,z);
          mesh(scene,new T.CircleGeometry(.092,12),labelGlow,x,4.615,z).rotation.x=Math.PI/2;
        }
      }
      const items = exhibits.filter(item => item.gallery === gallery.id);
      const offsets = items.length > 2 ? [[-3.9,-2.8],[0,-4],[3.9,-2.8],[4.9,3.1]] : [[-2.8,-2.6],[2.8,-2.6]];
      if (items.length === 1) offsets[0] = [0,-2.9];
      items.forEach((item,index) => {
        const x=center+offsets[index][0],z=offsets[index][1];
        const wide=item.prop==='skeleton';
        const width=wide?2.48:1.55,depth=wide?1.27:1.25;
        const plinth=standard('#e0cbb0');
        block(scene,wood,width*.96,.105,depth*.95,x,.052,z);
        block(scene,plinth,width,.91,depth,x,.56,z);
        block(scene,trim,width+.07,.085,depth+.075,x,1.04,z);
        mesh(scene,new T.PlaneGeometry(width*1.75,depth*1.95),shadow,x,.011,z).rotation.x=-Math.PI/2;
        const sign=label(item.name,item.material,'#413128','#715947');
        mesh(scene,new T.PlaneGeometry(width*.86,width*.86/4),sign,x,.66,z+depth/2+.011);
        const marker = document.createElement('button');
        marker.type='button';marker.className='exhibit-marker';marker.dataset.exhibit=item.id;
        marker.textContent=item.name;
        marker.addEventListener('click',()=>events.select(item));
        markerLayer.append(marker);
        const record = { x, z, width, depth, marker, focus: new T.Vector3(), item, gallery: gallery.id, object: null };
        cases.push(record);

        const place = object => {
          const bounds = new T.Box3().setFromObject(object);
          const dimensions = bounds.getSize(new T.Vector3());
          const middle = bounds.getCenter(new T.Vector3());
          const scaleLimit = Math.max(1.20, .35 / Math.max(dimensions.x, dimensions.y, dimensions.z));
          const scale = Math.min((width-.22)/dimensions.x, .96/dimensions.y, (depth-.18)/dimensions.z, scaleLimit);
          object.scale.setScalar(scale);
          object.position.set(x-middle.x*scale,1.09-bounds.min.y*scale,z-middle.z*scale);
          if (record.object) {
            scene.remove(record.object);
            disposeObjects(record.object);
          }
          record.object = object;
          record.focus.set(x,1.22+dimensions.y*scale,z);
          marker.dataset.modelFormat = object.userData.modelFormat ?? 'procedural';
          scene.add(object);
          markDirty();
        };
        place(artifact(item));
        loadArtifact(item).then(object => {
          if (object && !controller.signal.aborted && cases.includes(record)) place(object);
        });
        const warm=new T.PointLight('#ffdcb2',10,6,2);
        warm.position.set(x,3.5,z+1.1);scene.add(warm);
      });
    }
  }

  function go(area) {
    const gallery=galleries.find(item=>item.id===area);
    const nextFloor=gallery?.floor ?? (area === 'upper' ? 2 : 1);
    if (floor!==nextFloor) build(nextFloor);
    camera.position.set(gallery ? centerByGallery[area] : 0,eyeHeight,4.75);
    yaw=0; pitch=-.04; currentArea=undefined;keys.clear();markDirty();
  }
  function areaAt(x) {
    if(x < -5.31) return floor===1?'A':'C';
    if(x > 5.31) return floor===1?'B':'D';
    return floor===1?'lobby':'upper';
  }

  function pick(x,y) {
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),camera);
    const selectable=cases.filter(item=>item.gallery===currentArea);
    const hits=selectable.map(item=>({item,hit:ray.intersectObject(item.object,true)[0]}))
      .filter(({hit})=>hit).sort((a,b)=>a.hit.distance-b.hit.distance);
    return hits[0]?.item.item;
  }

  function updateMarkers(width,height) {
    nearest=undefined;
    let nearestDistance=10.5;
    camera.updateMatrixWorld();
    for(const record of cases) {
      if(!record.marker) continue;
      const distance=camera.position.distanceTo(record.focus);
      vector.copy(record.focus).project(camera);
      const seen=record.gallery===currentArea && distance<13 && vector.z<1 && vector.z>-1 && Math.abs(vector.x)<.97 && Math.abs(vector.y)<.94;
      record.marker.hidden=!seen;
      if(!seen) continue;
      record.marker.style.left = ((vector.x*.5+.5)*width)+'px';
      record.marker.style.top = ((.5-vector.y*.5)*height)+'px';
      if(distance<nearestDistance && Math.abs(vector.x)<.65) {
        nearestDistance=distance; nearest=record.item;
      }
    }
  }

  function update(elapsed, { width, height }) {
    const delta = Math.min(elapsed, .045);
    const forward=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
    const side=Number(keys.has('d'))-Number(keys.has('a'));
    const turning=Number(keys.has('arrowleft'))-Number(keys.has('arrowright'));
    if(turning) {yaw+=turning*delta*1.65;dirty=true;}
    if(forward || side) {
      const factor=delta*3.35/Math.hypot(forward,side);
      const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*factor;
      const dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*factor;
      temp.copy(camera.position);temp.x+=dx;
      if(walkable(temp,cases)) camera.position.x=temp.x;
      temp.copy(camera.position);temp.z+=dz;
      if(walkable(temp,cases)) camera.position.z=temp.z;
      dirty=true;
    }
    if (keys.size) invalidate();
    if (!width || !height || (!dirty && width === lastWidth && height === lastHeight)) return;
    lastWidth = width;
    lastHeight = height;
    camera.quaternion.setFromEuler(roll.set(pitch,yaw,0));
    const area=areaAt(camera.position.x);
    if(area!==currentArea) {currentArea=area;events.area(area);}
    updateMarkers(width,height);
    dirty=false;
  }

  const movement=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
  listen(window,'keydown',event=>{
    if (event.ctrlKey || event.metaKey || event.altKey || events.blocked() || event.target?.closest?.('input,textarea,dialog')) return;
    const key=event.key.toLowerCase();
    if(movement.includes(key)) {event.preventDefault();setKey(key,true);}
    if(key==='e' && nearest && !event.repeat) events.select(nearest);
  });
  listen(window,'keyup',event=>setKey(event.key.toLowerCase(),false));
  listen(window,'blur',()=>keys.clear());
  listen(canvas,'pointerdown',event=>{
    if(event.button!==0) return;
    canvas.focus({preventScroll:true});
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,distance:0};
    canvas.setPointerCapture(event.pointerId);
  });
  listen(canvas,'pointermove',event=>{
    if(!pointer || pointer.id!==event.pointerId) {
      if(event.pointerType==='mouse') canvas.style.cursor=pick(event.clientX,event.clientY)?'pointer':'grab';
      return;
    }
    const x=event.clientX-pointer.x,y=event.clientY-pointer.y;
    pointer.x=event.clientX;pointer.y=event.clientY;pointer.distance+=Math.hypot(x,y);
    if(pointer.distance>4) {
      yaw-=x*.0045;
      pitch=T.MathUtils.clamp(pitch-y*.0035,-1.2,1.2);
      markDirty();
    }
  });
  listen(canvas,'pointerup',event=>{
    if(pointer?.id!==event.pointerId) return;
    const item=pointer.distance<=6 && pick(event.clientX,event.clientY);
    pointer=undefined;
    if(item) events.select(item);
  });
  listen(canvas,'lostpointercapture',()=>{pointer=undefined;});
  function setKey(key, down) {
    if (down) {
      keys.add(key);
      invalidate();
    } else keys.delete(key);
  }
  go(events.start);
  return {
    go, update, setKey,
    stopMovement: () => keys.clear(),
    dispose() {
      controller.abort();
      markerLayer.replaceChildren();
      disposeObjects(scene);
      scene.clear();
    },
  };
}
