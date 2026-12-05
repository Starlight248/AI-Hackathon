import { entrance, landingEdge, lobby, lobbyStairs, stairBarrierZ } from './layout.js';
import { palette as c } from './geometry.js';
import { lettering, sign } from './materials.js';

export function buildStairs(scene, renderer) {
  const { block, solid, slopedBeam }=scene;
  const { z, width, landingHalfWidth, landingRise, sideRisers, frontRisers, frontTread }=lobbyStairs;
  const floor=entrance.floor;
  const landingFront=z-width/2;
  const firstStep=landingFront-frontRisers*frontTread;
  const tread=(landingEdge-landingHalfWidth)/(sideRisers-1);
  const rise=(lobby.upperRise-landingRise)/sideRisers;

  // A shared lower landing receives both flights from the approach steps.
  block(0,floor+landingRise/2,z,landingHalfWidth*2,landingRise,width,c.limestone);
  for(let step=0;step<frontRisers;step++) {
    const height=landingRise*(step+1)/frontRisers;
    const front=firstStep+step*frontTread;
    block(0,floor+height/2,front+frontTread/2,landingHalfWidth*2+.08,height,frontTread,c.limestone);
    block(0,floor+height-.022,front+.04,landingHalfWidth*2+.10,.044,.08,c.ivory);
  }
  solid(0,(firstStep+z+width/2)/2,landingHalfWidth*2+.08,z+width/2-firstStep);

  for(const side of [-1,1]) {
    for(let step=0;step<sideRisers-1;step++) {
      const distance=landingHalfWidth+step*tread;
      const y=landingRise+(step+1)*rise;
      const treadCap=.07;
      block(side*(distance+tread/2),floor+(y-treadCap)/2,z,tread,y-treadCap,width,c.limestone);
      block(side*(distance+tread/2-.017),floor+y-treadCap/2,z,tread+.034,treadCap,width+.045,c.ivory);
    }
    // The last riser uses the front edge and tread of the existing upper landing.
    solid(side*(landingHalfWidth+landingEdge)/2,z,landingEdge-landingHalfWidth,width);
    for(const edge of [-1,1]) {
      const railZ=z+edge*(width/2-.075);
      const startY=floor+landingRise+rise;
      const endY=floor+lobby.upperRise;
      const stringerZ=z+edge*(width/2+.023);
      slopedBeam([side*landingHalfWidth,startY-.19,stringerZ],[side*landingEdge,endY-.19],.23,.09,c.walnut);
      for(let step=0;step<sideRisers;step+=2) {
        const x=side*(landingHalfWidth+step*tread);
        const y=floor+landingRise+Math.min(step+1,sideRisers)*rise;
        block(x,y+.48,railZ,.07,.96,.07,c.walnut);
      }
      const from=[side*landingHalfWidth,startY+.97,railZ], to=[side*landingEdge,endY+.97];
      slopedBeam(from,to,.11,.12,c.walnut);
      slopedBeam([from[0],from[1]-.61,railZ],[to[0],to[1]-.61],.05,.07,c.brass);
    }
  }

  // The barrier explicitly closes an otherwise connected stair route.
  const barrierWidth=2.8;
  solid(0,stairBarrierZ,barrierWidth,.25);
  for(const x of [-barrierWidth/2,barrierWidth/2]) {
    block(x,floor+.53,stairBarrierZ,.12,1.06,.12,c.walnut);
    block(x,floor+1.1,stairBarrierZ,.19,.10,.19,c.brass);
  }
  block(0,floor+.55,stairBarrierZ,barrierWidth,.09,.08,c.brass);
  block(0,floor+.93,stairBarrierZ,barrierWidth,.10,.09,c.walnut);
  sign(scene,renderer,[0,floor+1.54,stairBarrierZ-.11],2.6,.72,[
    lettering.large('Level 2 · Galleries C & D',58),lettering.small('Coming soon',49),
  ]);
}
