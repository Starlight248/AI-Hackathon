import { entrance, galleries, galleryDimensions, lobby } from './layout.js';
import { palette as c } from './geometry.js';
import { floor, lettering, material, sign, texturedPanel } from './materials.js';

export function buildLobby(scene, renderer, textures) {
  const { block, wall } = scene;
  const { halfWidth, start, end, height } = lobby;
  const y=entrance.floor, length=end-start, center=(start+end)/2;
  const halfDoor=galleryDimensions.halfDoor;
  floor(scene,{x:0,y,z:center,width:halfWidth*2,depth:length},textures.tile,1.56);
  block(0,y+height,end-length/2,halfWidth*2,.22,length,c.cream);
  wall(0,y+height/2,end,halfWidth*2,height,.32,c.cream);

  function sideWall(side, from, to) {
    const z=(from+to)/2, depth=to-from;
    wall(side*halfWidth,y+height/2,z,.32,height,depth,c.cream);
    block(side*(halfWidth-.23),y+.46,z,.11,.92,depth,c.teal);
  }

  for(const side of [-1,1]) {
    let cursor=start;
    const sideGalleries=galleries.filter(gallery=>gallery.side===side);
    for(const gallery of sideGalleries) {
      sideWall(side,cursor,gallery.z-halfDoor);
      block(side*halfWidth,y+6.72,gallery.z,.32,6.96,2*halfDoor,c.cream);
      cursor=gallery.z+halfDoor;
    }
    sideWall(side,cursor,end);
    // Upper galleries overlook the central atrium.
    block(side*(halfWidth-1.02),y+4.73,center,2.12,.43,length,c.ivory);
    block(side*(halfWidth-2.10),y+5.17,center,.14,.8,length,c.timber);
    block(side*(halfWidth-2.10),y+5.64,center,.24,.14,length,c.walnut);
    block(side*(halfWidth-1.93),y+4.79,center,.16,.16,length,c.brass);
    for(let z=start+.8; z<end; z+=1.32) {
      block(side*(halfWidth-2.0),y+5.18,z,.16,.98,.14,c.brass);
      const panels=sideGalleries.every(gallery=>Math.abs(gallery.z-z)>3.6);
      if(panels && z>start+2 && z<end-7) {
        block(side*(halfWidth-.46),y+2.2,z,.15,2.48,.92,c.walnut);
        block(side*(halfWidth-.56),y+2.18,z,.025,1.98,.65,c.glow);
        block(side*(halfWidth-.42),y+6.8,z,.18,2.2,.79,c.teal);
      }
    }
    for(const z of [start+4,center,end-7]) {
      const x=side*(halfWidth-2.85);
      wall(x,y+.21,z,.60,.42,2.6,c.timber);
      block(x,y+.47,z,.76,.15,2.73,c.walnut);
    }
  }

  // High roof ribs, rear screen glazing and the split stair display.
  for(let z=start+2; z<end; z+=4.6) {
    block(0,y+height-.32,z,halfWidth*2,.16,.23,c.roof);
    block(0,y+height-.47,z,4.7,.10,.18,c.glow);
  }
  for(const x of [-2.12,0,2.12]) {
    block(x,y+6.95,end-.22,1.78,5.60,.1,c.teal);
    texturedPanel(scene,[x,y+6.95,end-.28],1.62,5.46,textures.screen,0,material.sign);
    block(x,y+6.95,end-.36,.043,5.46,.08,c.ivory);
  }
  wall(0,y+.26,end-3.6,8.5,.52,3.0,c.teal);
  block(0,y+.56,end-3.6,8.8,.12,3.2,c.ivory);
  for(const side of [-1,1]) {
    wall(side*5.7,y+.8,end-2.25,3.0,1.6,3.6,c.shadow);
    for(let index=0; index<14; index++) {
      const h=.32+index*.275;
      const x=side*(2.9+index*.30);
      block(x,y+h/2,end-1.44,.30,h,2.0,c.cream);
      block(x,y+h,end-1.44,.32,.055,2.03,c.ivory);
      block(x,y+h+.6,end-2.44,.092,1.20,.095,c.walnut);
      block(x,y+h+1.19,end-2.44,.36,.13,.15,c.walnut);
    }
  }
  sign(scene,renderer,[0,y+1.65,end-2.15],3.25,.64,[
    lettering.large('Muzium Negara',74),lettering.small('ATRIUM',36),
  ]);
}
