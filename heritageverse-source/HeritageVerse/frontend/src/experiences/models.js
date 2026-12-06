import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export function texture(paint, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

let grain;
function surface(color, metalness = 0, roughness = .74) {
  grain ??= texture((ctx, side) => {
    const pixels = ctx.createImageData(side, side);
    let seed = 3841;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(48271, seed) + 1) >>> 0;
      const shade = 205 + (seed % 48);
      pixels.data.set([shade, shade, shade, 255], i);
    }
    ctx.putImageData(pixels, 0, 0);
  }, 128);
  return new T.MeshStandardMaterial({ color, metalness, roughness, map: grain, bumpMap: grain, bumpScale: .015 });
}

export function mesh(group, geometry, material, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geometry, material);
  object.position.set(x, y, z);
  group.add(object);
  return object;
}

export function block(group, material, w, h, d, x, y, z) {
  return mesh(group, new T.BoxGeometry(w, h, d), material, x, y, z);
}

function shape(group, material, radius, x, y, z, sx = 1, sy = 1, sz = 1) {
  const object = mesh(group, new T.SphereGeometry(radius, 12, 10), material, x, y, z);
  object.scale.set(sx, sy, sz);
  return object;
}

function lathe(group, material, profile) {
  return mesh(group, new T.LatheGeometry(profile.map(point => new T.Vector2(...point)), 52), material);
}

function bar(group, material, start, finish, radius, farRadius = radius) {
  const a = new T.Vector3(...start);
  const b = new T.Vector3(...finish);
  const midpoint = a.clone().add(b).multiplyScalar(.5);
  const object = mesh(group, new T.CylinderGeometry(farRadius, radius, a.distanceTo(b), 8), material, ...midpoint);
  object.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
  return object;
}

function band(group, material, radius, thickness, y) {
  mesh(group, new T.TorusGeometry(radius, thickness, 8, 50), material, 0, y, 0).rotation.x = Math.PI / 2;
}

function bell(group) {
  const bronze = surface('#796e42', .62);
  const patina = surface('#71816d', .55);
  const dark = surface('#484235', .52);
  lathe(group, bronze, [[.38, 0], [.55, 0], [.54,.05], [.47,.12], [.41,.29], [.35,.66], [.30,.98], [.24,1.04], [0,1.04]]);
  for (const [radius, y] of [[.52,.07],[.44,.21],[.37,.55],[.31,.92],[.24,1.035]]) band(group, patina, radius, .018, y);
  const hook = mesh(group, new T.TorusGeometry(.13,.03,10,24), bronze, 0, 1.107, 0);
  hook.scale.x = .80;
  for (let i = 0; i < 20; i += 1) {
    const angle = i / 20 * Math.PI * 2;
    for (const [y, r] of [[.16,.462],[.60,.364],[.84,.326]]) {
      const stud = shape(group, i % 3 === 0 ? dark : patina, .022, r*Math.cos(angle), y, r*Math.sin(angle), 1, 1.85, 1);
      stud.rotation.z = i % 2 ? .4 : -.4;
    }
  }
}

function pottery(group) {
  const clay = surface('#a16446');
  const red = surface('#693c2e');
  const sand = surface('#b38261');
  lathe(group, clay, [[0,.02],[.25,.02],[.29,.11],[.42,.25],[.50,.47],[.49,.60],[.41,.75],[.31,.85],[.30,.97],[.35,1.05],[.35,1.09],[.29,1.09],[.24,1.02],[.24,.92],[.28,.83],[.35,.72],[.43,.56],[.42,.40],[.35,.22],[0,.11]]);
  for (const [r,y] of [[.32,.13],[.40,.23],[.50,.47],[.50,.53],[.45,.69],[.349,1.065]]) band(group, red, r, .010, y);
  const points = Array.from({ length: 81 }, (_, i) => {
    const angle = i / 80 * Math.PI * 2;
    return new T.Vector3(.498 * Math.cos(angle), i % 2 ? .54 : .585, .498 * Math.sin(angle));
  });
  mesh(group, new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 160, .009, 5, true), sand);
}

function skeleton(group) {
  const bone = surface('#d3b894');
  const dark = surface('#867055');
  const bed = surface('#685343');
  block(group, bed, 2.18, .08, .90, 0, .04, 0);
  shape(group, bone, .16, -.79,.235,-.08,1.08, .92, .88);
  shape(group, dark, .041, -.89,.323,.015,1.1,.35,.85);
  shape(group, bone, .095, -.67,.175,-.038,1,.65,.78);
  for (let i = 0; i < 10; i += 1) {
    const x = -.55 + i * .071;
    shape(group, bone, .046, x,.112,-.05,1.10,.7,1);
    if (i < 6) {
      const size = .13 - Math.abs(i-2)*.012;
      const rib = mesh(group, new T.TorusGeometry(size,.013,7,19,Math.PI*1.72), bone,x,.114,-.052);
      rib.rotation.y = Math.PI / 2 - .16;
      rib.scale.y = .64;
    }
  }
  shape(group, bone, .12, .15,.115,-.06,1.18,.57,1.16);
  for (const [a,b] of [
    [[.19,.13,-.04],[.54,.18,-.28]],[[.54,.18,-.28],[.92,.12,-.12]],[[.20,.12,.02],[.53,.135,.27]],[[.53,.135,.27],[.86,.12,.17]],
    [[-.49,.13,-.17],[-.28,.12,-.32]],[[-.28,.12,-.32],[.045,.11,-.28]],[[-.48,.13,.12],[-.18,.14,.36]],[[-.18,.14,.36],[.15,.12,.22]],
  ]) bar(group,bone,a,b,.029,.019);
}

function statue(group) {
  const stone = surface('#92846b');
  const detail = surface('#a19273');
  const base = mesh(group, new T.CylinderGeometry(.30,.33,.12,10), stone, 0,.06,0);
  base.scale.z=.76;
  shape(group, stone, .24, 0,.25,0, 1,.61,.8);
  shape(group, detail, .19, 0,.49,0,.71,1.45,.51);
  shape(group, stone, .11, 0,.806,.012,.79,1.06,.72);
  mesh(group, new T.ConeGeometry(.081,.18,10), detail, 0,.949,.009);
  bar(group, stone, [-.125,.64,0],[-.235,.45,.055],.055,.036);
  bar(group, stone, [-.235,.45,.055],[-.16,.30,.15],.036,.026);
  bar(group, stone, [.125,.64,0],[.235,.46,.07],.055,.032);
  bar(group, stone, [.235,.46,.07],[.22,.62,.14],.032,.025);
  const cape = mesh(group, new T.TorusGeometry(.41,.037,9,34,Math.PI*1.45), stone,0,.60,-.12);
  cape.rotation.z=-Math.PI*.225;
  cape.scale.x=.80;
  for (let i=0;i<5;i+=1) band(group,detail,.14-i*.012,.008,.36+i*.032);
}

function throne(group) {
  const gold = surface('#b68a49', .57);
  const carved = surface('#67452f', .19);
  const fabric = surface('#75293c');
  block(group, carved, .86,.16,.69,0,.12,0);
  block(group, gold, .76,.07,.6,0,.29,0);
  block(group, fabric, .63,.09,.51,0,.36,.025);
  block(group, gold, .70,.75,.08,0,.65,-.31);
  block(group, fabric, .52,.62,.06,0,.67,-.251);
  shape(group, gold,.29,0,1.025,-.30,1,.54,.23);
  for(const x of [-.34,.34]){
    block(group,gold,.075,.23,.52,x,.48,0);
    for(const z of [-.24,.25]) block(group,carved,.075,.20,.07,x,.2,z);
    shape(group,gold,.07,x,.61,.24);
  }
  for (let i=0;i<7;i+=1) shape(group,gold,.023,(i-3)*.07,.78,-.211);
}

function flower(group) {
  const gold = surface('#e5bc66', .74, .36);
  const bark = surface('#ac753d', .44);
  lathe(group,bark,[[0,.01],[.29,.01],[.27,.055],[.14,.13],[.17,.21],[.23,.31],[.18,.35],[.1,.35],[0,.32]]);
  bar(group,bark,[0,.34,0],[0,1.51,0],.035,.015);
  for(let i=0;i<6;i+=1){
    const angle = i*2.39996;
    const y=.48+i*.14;
    const r=.43-i*.038;
    const x=r*Math.cos(angle), z=r*Math.sin(angle);
    bar(group,bark,[0,y,0],[x,y+.31,z],.015,.009);
    for(let j=1;j<=4;j+=1){
      const spread=j*.24;
      const gx=x*spread, gz=z*spread, gy=y+.31*spread;
      const leaf=shape(group,gold,.088,gx,gy+.032,gz,.39,1.1,.15);
      leaf.rotation.y= -angle + j*.55;
      leaf.rotation.z = (j%2 ? 1 : -1)*.65;
      for(let k=0;k<5;k+=1){
        const petal=k*2*Math.PI/5;
        shape(group,gold,.033,gx+Math.cos(petal)*.037,gy+.085,gz+Math.sin(petal)*.037,.86,.3,1.15);
      }
    }
  }
  shape(group,gold,.065,0,1.535,0,1,1.56,1);
}

function dredge(group) {
  const iron=surface('#687579',.52);
  const dark=surface('#413b37',.54);
  const timber=surface('#9c8060');
  block(group,dark,1.58,.19,.79,-.09,.10,0);
  block(group,timber,1.38,.055,.72,-.12,.23,0);
  block(group,iron,.68,.34,.66,-.30,.40,0);
  block(group,dark,.73,.06,.71,-.30,.595,0);
  for(const z of [-.35,.35]){
    for(const x of [-.70,-.28,.16]) bar(group,iron,[x,.23,z],[x,.76,z],.017);
    bar(group,iron,[-.73,.75,z],[.22,.75,z],.018);
    bar(group,iron,[.06,.70,z],[.79,.18,z],.023);
    bar(group,iron,[.15,.57,z],[.85,.10,z],.016);
    for(let i=0;i<6;i+=1) block(group,dark,.09,.07,.09,.16+i*.11,.54-i*.079,z);
  }
  for(let i=0;i<4;i+=1) block(group,dark,.083,.11,.01,-.54+i*.15,.44,.335);
  mesh(group,new T.CylinderGeometry(.046,.057,.27,10),dark,-.47,.75,.20);
}

function royalDocument(group) {
  const wood=surface('#74533d');
  const paper=surface('#d6bb8a');
  const ink=surface('#857151');
  const gold=surface('#bca157',.30);
  const card=new T.Group();
  group.add(card);card.position.set(0,.51,0);card.rotation.x=-.37;
  block(card,wood,.89,1.05,.062,0,0,0);
  block(card,gold,.82,.98,.016,0,0,.037);
  block(card,paper,.768,.926,.017,0,0,.046);
  mesh(card,new T.CircleGeometry(.055,20), gold,0,.28,.058);
  for(let i=0;i<10;i+=1) block(card,ink,i%4===0?.36:.55,.009,.003,0,.14-i*.047,.057);
  block(card,ink,.15,.014,.003,.19,-.36,.057);
}

function flatFigure(group, material, coords, depth = .025) {
  const shape = new T.Shape();
  coords.forEach(([x,y], i) => i ? shape.lineTo(x,y) : shape.moveTo(x,y));
  shape.closePath();
  return mesh(group,new T.ExtrudeGeometry(shape,{ depth, bevelEnabled: false }),material);
}

function kite(group) {
  const wine=surface('#852d42');
  const amber=surface('#d8a74d',.26);
  const red=surface('#af413f');
  const bamboo=surface('#876a41');
  const wing=[[-.75,1.16],[-.56,1.31],[-.30,1.37],[0,1.30],[.30,1.37],[.56,1.31],[.75,1.16],[.49,1.17],[.22,1.04],[0,.80],[-.22,1.04],[-.49,1.17]];
  const tail=[[-.51,.77],[-.42,.49],[-.24,.28],[0,.19],[.24,.28],[.42,.49],[.51,.77],[.28,.55],[0,.52],[-.28,.55]];
  flatFigure(group,wine,wing);
  flatFigure(group,red,tail);
  bar(group,bamboo,[0,.23,-.018],[0,1.50,-.018],.018);
  for(const line of [wing,tail]) {
    line.forEach(([x,y],i) => {
      const [u,v]=line[(i+1)%line.length];
      bar(group,amber,[x,y,.023],[u,v,.023],.010);
    });
  }
  for (let i=0;i<14;i+=1){
    const x=(i%7-3)*.155;
    const y=i<7 ? 1.18-.10*(1-Math.abs(x)*2) : .36+.7*x*x;
    for(let j=0;j<5;j+=1){
      const a=j/5*Math.PI*2;
      const petal=shape(group,amber,.029,x+Math.cos(a)*.027,y+Math.sin(a)*.027,.031,1,.49,.21);
      petal.rotation.z=a;
    }
  }
}

function top(group) {
  const wood=surface('#98572f');
  const grainDark=surface('#633821');
  const banding=surface('#ba8a56',.26);
  lathe(group,wood,[[0,0],[.045,.038],[.061,.15],[.44,.31],[.56,.37],[.56,.41],[.50,.47],[.35,.52],[.19,.54],[.11,.55],[.115,.68],[0,.69]]);
  for (const [r,y] of [[.23,.215],[.39,.28],[.537,.36],[.555,.41],[.48,.48],[.33,.528],[.112,.65]]) {
    band(group,y > .32 && y < .49 ? banding : grainDark,r,.008,y);
  }
}

function puppet(group) {
  const hide=surface('#b4763c');
  const enamel=surface('#d99d50');
  const paint=surface('#75343b');
  const frame=surface('#50362c');
  const body=[[-.21,.28],[-.11,.55],[-.22,.81],[-.14,1.01],[-.05,1.06],[-.09,1.21],[-.18,1.31],[-.16,1.43],[-.04,1.40],[.03,1.57],[.11,1.47],[.19,1.60],[.21,1.34],[.32,1.29],[.40,1.23],[.22,1.23],[.13,1.14],[.10,1.04],[.23,.89],[.21,.69],[.32,.43],[.22,.24],[.10,.25],[.08,.60],[-.01,.53],[-.06,.26]];
  const figure=flatFigure(group,hide,body);
  figure.position.x=-.06;
  flatFigure(group,paint,[[-.18,.55],[-.22,.73],[.11,.78],[.20,.56],[.10,.45],[-.05,.48]]).position.z=.025;
  for(const x of [-.16,.09]){
    const end=x<0?-.57:.52;
    bar(group,enamel,[x,.89,.022],[end*.70,.62,.022],.039,.029);
    bar(group,hide,[end*.70,.62,.022],[end,.80,.022],.029,.018);
    bar(group,frame,[end,.80,0],[end+.06,.04,0],.014);
    shape(group,enamel,.04,end,.80,.029);
  }
  bar(group,frame,[0,0,-.03],[0,1.11,-.03],.017);
  for(let i=0;i<11;i+=1){
    const y=.54+i*.033;
    for(const x of [-.13,-.05,.03,.11]) shape(group,enamel,.012,x,y,.06,1,.52,.35);
  }
  shape(group,frame,.027,.082,1.293,.039,.95,.55,.5);
}

const props = { bell, pot: pottery, skeleton, statue, throne, flower, dredge, document: royalDocument, puppet, top, kite };

export function artifact(exhibit) {
  const group = new T.Group();
  props[exhibit.prop](group);
  return group;
}

const models = new Map();
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export async function loadArtifact(exhibit) {
  const path = exhibit.model ?? import.meta.env.BASE_URL + 'models/' + exhibit.id + '.glb';
  if (!models.has(path)) {
    models.set(path, loader.loadAsync(path).then(({ scene }) => {
      const dimensions = new T.Box3().setFromObject(scene).getSize(new T.Vector3());
      if (!Number.isFinite(dimensions.lengthSq()) || dimensions.lengthSq() === 0) return null;
      scene.userData.modelFormat = 'gltf';
      scene.traverse(object => { object.userData.sharedAsset = true; });
      return scene;
    }).catch(() => null));
  }
  const model = await models.get(path);
  return model ? clone(model) : null;
}

export function disposeObjects(root) {
  const geometries = new Set();
  const materials = new Set();
  root.traverse(object => {
    if (object.userData.sharedAsset) return;
    if (object.geometry) geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (material) materials.add(material);
    }
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(material => {
    if (material.map && material.map !== grain) material.map.dispose();
    material.dispose();
  });
}
