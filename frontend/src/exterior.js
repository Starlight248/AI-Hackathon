import { entrance, lobby, steps } from './layout.js';
import { palette as c } from './geometry.js';
import { lettering, material, sign, texturedPanel } from './materials.js';

export function buildExterior(scene, renderer, textures) {
  const { block, wall, gable } = scene;
  const { z, floor, halfDoor, bays } = entrance;
  block(0,-.22,2,44,.36,26,c.grass);
  block(0,-.12,1,21,.24,10,c.limestone);
  for (let index=0; index<steps.count; index++) {
    const height = (index+1)*steps.rise;
    const start = steps.start + index*steps.run;
    const end = Math.min(z,steps.start + (index+1)*steps.run);
    block(0,height/2-.025,(start+end)/2,steps.halfWidth*2,height+.05,end-start,c.limestone);
    block(0,height-.02,start+.025,steps.halfWidth*2+.02,.04,.05,c.ivory);
  }
  for(const side of [-1,1]) {
    block(side*9.72,.58,9.8,.56,1.26,8.2,c.cream);
    block(side*10.02,1.26,10,.65,.20,8.5,c.roof);
    block(side*10.4,.8,6,.75,1.6,1.2,c.ivory);
    const wing = side*(lobby.halfWidth+6.275);
    block(wing,floor/2,z+.52,12.55,floor,1.9,c.limestone);
    block(wing,floor+2.18,z+.52,12.55,4.36,1.9,c.cream);
    block(wing,floor+4.47,z+.28,13.05,.25,2.7,c.roof);
    block(wing,floor+.44,z-.49,12.44,.88,.12,c.limestone);
    for (const offset of [-4.42,-2.21,0,2.21,4.42]) {
      texturedPanel(scene,[wing+offset,floor+2.42,z-.46],2.06,2.84,textures.screen);
    }
  }

  const blockFacade = (x,width) => wall(x,floor+1.65,z,width,3.3,.54,c.cream);
  const leftOpening = bays[0].x - halfDoor, rightOpening = bays[0].x + halfDoor;
  const edge = lobby.halfWidth;
  blockFacade((-edge + leftOpening)/2,leftOpening+edge);
  blockFacade((edge + rightOpening)/2,edge-rightOpening);
  block(0,floor+7,z,edge*2,7.4,.58,c.cream);
  gable(0,floor+10.65,floor+17.7,z,edge*2+3.2,2.4,c.roof);
  gable(0,floor+10.26,floor+16.3,z-1.25,edge*2+1.15,.22,c.cream);
  gable(0,floor+10.96,floor+17.85,z-1.45,edge*2+3.5,.24,c.roof);
  gable(0,floor+10.64,floor+16.95,z-1.6,edge*2+.9,.12,c.ivory);
  block(0,floor+12.05,z-1.72,5.1,.16,.42,c.roof);
  block(0,floor+13.22,z-1.73,3.65,.20,.55,c.roof);

  for(const bay of bays) {
    const { x, id, title, subtitle } = bay;
    if(id!=='entrance') {
      block(x,floor+1.56,z-.30,halfDoor*2,3.12,.13,c.shadow);
      if(id==='tickets') {
        wall(x,floor+.34,z-.45,3.32,.68,.43,c.timber);
        block(x,floor+.74,z-.51,3.60,.12,.49,c.brass);
        block(x,floor+1.76,z-.405,3.03,1.95,.04,c.glass);
        block(x,floor+1.76,z-.446,.065,1.95,.055,c.roof);
        block(x,floor+1.76,z-.45,3.03,.055,.06,c.roof);
      }
    }
    for (const side of [-1,1]) block(x+side*(halfDoor+.20),floor+3.9,z-.47,.33,7.85,.46,c.ivory);
    gable(x,floor+3.18,floor+5.01,z-1.17,3.96,2.32,c.ivory);
    gable(x,floor+3.48,floor+5.33,z-2.34,4.06,.15,c.roof);
    gable(x,floor+3.22,floor+5.04,z-2.43,3.82,.12,c.cream);
    texturedPanel(scene,[x,floor+6.85,z-.31],2.84,3.33,textures.screen);
    block(x,floor+6.85,z-.35,.07,3.31,.055,c.ivory);
    sign(scene,renderer,[x,floor+2.92,z-.63],2.67,.58,[
      lettering.large(title,69),lettering.small(subtitle,36),
    ]);
  }
  sign(scene,renderer,[0,floor+9.24,z-.325],7.6,1.57,[
    lettering.large('MUZIUM NEGARA',108),lettering.small('National Museum',43),
  ]);
}
