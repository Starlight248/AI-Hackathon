import { entrance, galleries, galleryDimensions, landingEdge, lobby, lobbyStairs } from './layout.js';
import { palette as c } from './geometry.js';
import { floor, material, texturedPanel } from './materials.js';
import { buildStairs } from './stairs.js';

export function buildLobby(scene, renderer, textures) {
  const { block, wall } = scene;
  const { halfWidth, start, end, height, upperRise, upperWalkway } = lobby;
  const y=entrance.floor, length=end-start, center=(start+end)/2;
  const halfDoor=galleryDimensions.halfDoor;
  floor(scene,{x:0,y,z:center,width:halfWidth*2,depth:length},textures.tile,1.56);
  block(0,y+height,center,halfWidth*2,.22,length,c.cream);
  wall(0,y+height/2,end,halfWidth*2,height,.32,c.cream);


  function sideBand(side, level, portals) {
    const bottom = level === 1 ? 0 : upperRise;
    const top = level === 1 ? upperRise : height;
    const boundary = level === 1 ? wall : block;
    let cursor=start;
    function segment(to) {
      const z=(cursor+to)/2, depth=to-cursor;
      boundary(side*halfWidth,y+(bottom+top)/2,z,.32,top-bottom,depth,c.cream);
      block(side*(halfWidth-.23),y+bottom+.46,z,.11,.92,depth,c.teal);
    }
    for(const { z } of portals) {
      segment(z-halfDoor);
      const doorTop=bottom+3.25;
      block(side*halfWidth,y+(doorTop+top)/2,z,.32,top-doorTop,2*halfDoor,c.cream);
      cursor=z+halfDoor;
    }
    segment(end);
  }

  const upperY=y+upperRise, deckThickness=.42;
  const landingStart=lobbyStairs.z-lobbyStairs.width/2;
  const landingEnd=lobbyStairs.z+lobbyStairs.width/2;
  for(const side of [-1,1]) {
    const portalsFor = level => galleries.filter(gallery=>gallery.side===side && gallery.level===level)
      .flatMap(gallery=>gallery.portals).sort((a,b)=>a.z-b.z);
    const downstairs=portalsFor(1), upstairs=portalsFor(2);
    sideBand(side,1,downstairs);
    sideBand(side,2,upstairs);

    const deckX=side*(halfWidth-upperWalkway/2);
    block(deckX,upperY-deckThickness/2,center,upperWalkway,deckThickness,length,c.ivory);
    const railX=side*landingEdge;
    // Leave the two stair arrivals clear of the balcony balustrade.
    for(const [from,to] of [[start,landingStart],[landingEnd,end]]) {
      block(railX,upperY+1.03,(from+to)/2,.16,.13,to-from,c.walnut);
      block(railX,upperY+.21,(from+to)/2,.16,.18,to-from,c.timber);
      for(let z=from+.12;z<to;z+=.72) block(railX,upperY+.58,z,.10,1.04,.10,c.walnut);
    }

    for(let z=start+2.1; z<end-7; z+=1.33) {
      if(downstairs.every(portal=>Math.abs(portal.z-z)>2.46)) {
        block(side*(halfWidth-.46),y+2.2,z,.15,2.48,.92,c.walnut);
        block(side*(halfWidth-.56),y+2.18,z,.025,1.98,.65,c.glow);
      }
      if(upstairs.every(portal=>Math.abs(portal.z-z)>2.46)) {
        block(side*(halfWidth-.42),upperY+1.85,z,.18,2.2,.79,c.teal);
      }
    }
    for(const z of [start+4,center,end-7]) {
      const x=side*(halfWidth-2.85);
      wall(x,y+.21,z,.60,.42,2.6,c.timber);
      block(x,y+.47,z,.76,.15,2.73,c.walnut);
    }
  }

  const bridgeDepth=1.28;
  block(0,upperY-deckThickness/2,end-bridgeDepth/2,landingEdge*2,deckThickness,bridgeDepth,c.ivory);
  block(0,upperY+1.03,end-bridgeDepth,landingEdge*2,.13,.16,c.walnut);
  for(let x=-landingEdge+.17;x<landingEdge;x+=.72) {
    block(x,upperY+.56,end-bridgeDepth,.10,1.02,.10,c.walnut);
  }

  for(let z=start+2; z<end; z+=4.6) {
    block(0,y+height-.32,z,halfWidth*2,.16,.23,c.roof);
    block(0,y+height-.47,z,4.7,.10,.18,c.glow);
  }
  for(const x of [-2.12,0,2.12]) {
    block(x,y+7.38,end-.22,1.78,4.47,.1,c.teal);
    texturedPanel(scene,[x,y+7.38,end-.28],1.62,4.34,textures.screen,0,material.sign);
    block(x,y+7.38,end-.36,.043,4.34,.08,c.ivory);
  }
  buildStairs(scene,renderer);
}
