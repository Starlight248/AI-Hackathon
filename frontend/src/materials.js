import { panel, palette, quad } from './geometry.js';

export const material = { sign: 1, artifact: 2, finish: 3 };

function texture(renderer, width, height, paint, repeat = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  return renderer.texture(canvas, repeat);
}

function framedSign(ctx, w, h, lines) {
  const pad = Math.max(6, h*.05);
  ctx.fillStyle = '#223431';
  ctx.fillRect(0,0,w,h);
  ctx.strokeStyle = '#c3a577';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad,pad,w-pad*2,h-pad*2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [index, [text, size, family, color]] of lines.entries()) {
    ctx.font = size + 'px ' + family;
    ctx.fillStyle = color;
    ctx.fillText(text, w/2, h*(index+1)/(lines.length+1), w-pad*4);
  }
}

export const lettering = {
  large: (text, size = 92) => [text,size,'Georgia, serif','#fff1d3'],
  small: (text, size = 43) => [text,size,'Segoe UI, sans-serif','#e8c78a'],
};

export function sign(scene, renderer, position, width, height, lines, facing = 0) {
  const map = texture(renderer, 768, Math.round(768*height/width), (ctx,w,h) => framedSign(ctx,w,h,lines));
  texturedPanel(scene, position, width, height, map, facing, material.sign);
}

export function texturedPanel(scene, position, width, height, map, facing = 0, mode = material.finish) {
  const vertices = [];
  panel(vertices,position,width,height,facing);
  scene.surface(vertices,map,mode);
}

export function floor(scene, { x, y, z, width, depth }, map, tileSize) {
  const vertices = [];
  const a=x-width/2,b=x+width/2,c=z-depth/2,d=z+depth/2;
  quad(vertices,[a,y,c],[b,y,c],[b,y,d],[a,y,d],[0,1,0],palette.white,[width/tileSize,depth/tileSize]);
  scene.surface(vertices,map,material.finish);
}

function ellipse(ctx, x, y, rx, ry, angle, fill, stroke) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
  if (fill) { ctx.fillStyle=fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle=stroke; ctx.stroke(); }
}

function rosette(ctx,x,y,r,base,petal,center) {
  ellipse(ctx,x,y,r,r,0,base,center);
  for (let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    ellipse(ctx,x+Math.cos(angle)*r*.51,y+Math.sin(angle)*r*.51,r*.42,r*.15,angle,petal,center);
  }
  ellipse(ctx,x,y,r*.19,r*.19,0,center);
}

function walnut(ctx,w,h) {
  ctx.fillStyle='#563323';
  ctx.fillRect(0,0,w,h);
  const planks=['#633d2b','#513222','#744a34','#583a2a','#6c452e','#533425','#794c31','#623d2a'];
  planks.forEach((color,i)=>{
    const x=i*w/planks.length, width=w/planks.length;
    ctx.fillStyle=color;
    ctx.fillRect(x+1,0,width-2,h);
    ctx.fillStyle='#301e17';
    ctx.fillRect(x,(i*97)%h,width,2);
    for(let row=0;row<18;row++){
      const margin=(row+1)*width/19;
      ctx.beginPath();
      ctx.moveTo(x+margin,0);
      for(let y=0;y<=h;y+=16){
        ctx.lineTo(x+margin+Math.sin(y*.021+row*.4+i)*1.45,y);
      }
      ctx.strokeStyle=row%5===0?'#efaf7952':'#2f1a1647';
      ctx.stroke();
    }
  });
}

function carving(ctx,w,h) {
  const grad=ctx.createLinearGradient(0,0,w,0);
  grad.addColorStop(0,'#382013'); grad.addColorStop(.46,'#86582e'); grad.addColorStop(1,'#3a2013');
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,w,h);
  ctx.lineWidth=3;
  ctx.strokeStyle='#d6a15d';
  ctx.strokeRect(8,8,w-16,h-16);
  ctx.strokeStyle='#2b170e';
  ctx.strokeRect(15,15,w-30,h-30);
  for (let i=0;i<5;i++) {
    const x=w*(i+.5)/5;
    ctx.lineWidth=4;
    rosette(ctx,x,h/2,h*.32,'#54331d','#9a6436','#e2b16a');
    ctx.beginPath();
    ctx.moveTo(x-h*.54,h*.75);
    ctx.quadraticCurveTo(x,h*.97,x+h*.50,h*.23);
    ctx.moveTo(x-h*.50,h*.23);
    ctx.quadraticCurveTo(x,h*.03,x+h*.54,h*.75);
    ctx.strokeStyle='#cf995a';
    ctx.stroke();
  }
}

export function createMaterials(renderer) {
  return {
    walnut: texture(renderer,512,512,walnut,true),
    carving: texture(renderer,768,184,carving),
    tile: texture(renderer,256,256,(ctx,w,h)=>{
      ctx.fillStyle='#d5ccad'; ctx.fillRect(0,0,w,h);
      ctx.lineWidth=4;
      for(const x of [64,192]) for(const y of [64,192]) {
        rosette(ctx,x,y,56,'#325567','#b9c2aa','#dbb877');
        ellipse(ctx,x,y,59,59,0,null,'#496476');
      }
      ctx.strokeStyle='#8b8d79'; ctx.strokeRect(1,1,w-2,h-2);
    },true),
    screen: texture(renderer,288,480,(ctx,w,h)=>{
      ctx.fillStyle='#344b4c'; ctx.fillRect(0,0,w,h);
      ctx.lineWidth=3;
      for(const x of [48,144,240]) for(const y of [48,144,240,336,432]) {
        rosette(ctx,x,y,37,'#49666b','#8fb3ab','#eadbb3');
        ctx.strokeStyle='#ab9a73'; ctx.strokeRect(x-44,y-44,88,88);
      }
    }),
  };
}
