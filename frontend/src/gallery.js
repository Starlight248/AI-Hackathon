import { galleryDimensions, lobby } from './layout.js';
import { palette as c } from './geometry.js';
import { floor, lettering, sign, texturedPanel } from './materials.js';

export function buildGallery(scene, renderer, textures, gallery) {
  const { block, wall } = scene;
  const { side, z, near, far, open, name, signTitle, exhibits, portals, floor: y, level } = gallery;
  const { width, halfDoor }=galleryDimensions;
  const height = level === 1 ? lobby.upperRise - .23 : lobby.height - lobby.upperRise - .16;
  const inner=side*lobby.halfWidth, outside=side*(lobby.halfWidth+width), center=(inner+outside)/2;
  const depth=far-near;
  const front = distance => inner-side*distance;

  for (const portal of portals) {
    const doorZ = portal.z;
    const route = portal.role === 'entrance' ? 'Entrance' : 'Exit';
    for (const border of [-1,1]) {
      block(front(.18),y+1.65,doorZ+border*(halfDoor+.13),.48,3.42,.33,c.timber);
      block(front(.32),y+1.65,doorZ+border*(halfDoor+.13),.19,3.03,.21,c.brass);
    }
    block(front(.17),y+3.67,doorZ,.58,.8,halfDoor*2+.74,c.walnut);
    texturedPanel(scene,[front(.47),y+3.65,doorZ],halfDoor*2+.47,.69,textures.carving,side);
    sign(scene,renderer,[front(.49),y+4.30,doorZ],3.12,.43,[
      lettering.large(name + ' · ' + route,54),lettering.small(open ? 'Level ' + level : 'Coming soon',30),
    ],side);
    if (open) {
      sign(scene,renderer,[front(-.18),y+3.61,doorZ],2.21,.44,[
        lettering.large(portal.role === 'exit' ? 'Exit to Lobby' : 'Gallery Entrance',62),
      ],-side);
    }
    block(inner,y+.025,doorZ,.80,.05,halfDoor*2,c.brass);
  }
  block(center,y+height,z,width,.22,depth,c.shadow);
  if (!open) {
    block(center,y-.10,z,width,.20,depth,c.limestone);
    for (const edge of [near,far]) block(center,y+height/2,edge,width,height,.26,c.dark);
    block(outside,y+height/2,z,.32,height,depth,c.dark);
    return;
  }
  floor(scene,{x:center,y,z,width,depth},textures.walnut,2.4);
  // Furnish the larger plan along both long walls while leaving the route between doors clear.
  for (const end of [-1,1]) {
    const benchZ=z+end*depth*.36;
    const benchX=inner+side*width*.55;
    wall(benchX,y+.22,benchZ,2.65,.44,.78,c.walnut);
    block(benchX,y+.47,benchZ,2.86,.12,.94,c.timber);
    block(benchX,y+.55,benchZ,2.54,.04,.82,c.brass);
  }
  for(const edge of [near,far]) {
    wall(center,y+height/2,edge,width,height,.26,c.dark);
    const toward=edge<z ? .15 : -.15;
    block(center,y+.71,edge+toward,width,1.42,.08,c.timber);
    block(center,y+1.46,edge+toward,width,.085,.09,c.brass);
    for(let distance=2;distance<width;distance+=3.75) {
      const x=inner+side*distance;
      block(x,y+height/2,edge+toward,.15,height,.13,c.walnut);
      if(distance<12) block(x,y+3.45,edge+toward*1.4,.70,.18,.19,c.glow);
    }
  }
  wall(outside,y+height/2,z,.32,height,depth,c.dark);
  block(outside-side*.19,y+1.04,z,.10,.08,depth,c.brass);
  sign(scene,renderer,[outside-side*.23,y+3.12,z],5.52,1.64,[
    lettering.small(name,53),lettering.large(signTitle,78),
    lettering.small(exhibits.map(exhibit=>exhibit.title.toUpperCase()).join('   /   '),33),
  ],side);
  for(const offset of [-depth*.32,-depth*.12,depth*.12,depth*.32]) {
    block(center,y+height-.23,z+offset,width,.15,.20,c.walnut);
    for(const fraction of [.25,.5,.75]) {
      const distance=width*fraction;
      block(inner+side*distance,y+height-.36,z+offset,1.12,.12,.30,c.brass);
      block(inner+side*distance,y+height-.44,z+offset,1.02,.045,.22,c.glow);
    }
  }
  for(const exhibit of exhibits) {
    const { x, z: displayZ, title }=exhibit;
    wall(x,y+.46,displayZ,1.82,.92,2.4,c.shadow);
    block(x,y+.075,displayZ,2.10,.15,2.66,c.walnut);
    block(x,y+.965,displayZ,2.13,.09,2.67,c.brass);
    block(x,y+1.025,displayZ,2.12,.065,2.65,c.ivory);
    sign(scene,renderer,[x-side*.923,y+.67,displayZ],1.87,.42,[lettering.large(title,97)],side);
  }
}
