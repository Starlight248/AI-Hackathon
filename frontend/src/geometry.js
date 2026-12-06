export const palette = {
  cream: [.77,.72,.62], ivory: [.92,.86,.75], limestone: [.63,.61,.56],
  roof: [.22,.25,.27], shadow: [.16,.18,.17], dark: [.11,.19,.18],
  teal: [.17,.37,.39], timber: [.34,.19,.11], walnut: [.26,.14,.084],
  brass: [.83,.63,.32], gold: [1,.81,.51], glow: [1,.91,.69],
  grass: [.22,.35,.28], glass: [.68,.82,.77], white: [1,1,1],
};

export function quad(out, a, b, c, d, normal, color, repeat = [1,1]) {
  const [u,v] = repeat;
  for (const [point, uv] of [[a,[0,v]], [b,[u,v]], [c,[u,0]], [a,[0,v]], [c,[u,0]], [d,[0,0]]]) {
    out.push(...point, ...normal, ...uv, ...color);
  }
}

function triangle(out, a, b, c, color) {
  const u = b.map((value, axis) => value - a[axis]);
  const v = c.map((value, axis) => value - a[axis]);
  const normal = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
  for (const point of [a, b, c]) out.push(...point, ...normal, 0,0, ...color);
}

export function box(out, x, y, z, width, height, depth, color) {
  const l=x-width/2, r=x+width/2, b=y-height/2, t=y+height/2, f=z-depth/2, k=z+depth/2;
  quad(out, [l,b,f],[r,b,f],[r,t,f],[l,t,f],[0,0,-1],color);
  quad(out, [r,b,k],[l,b,k],[l,t,k],[r,t,k],[0,0,1],color);
  quad(out, [l,b,k],[l,b,f],[l,t,f],[l,t,k],[-1,0,0],color);
  quad(out, [r,b,f],[r,b,k],[r,t,k],[r,t,f],[1,0,0],color);
  quad(out, [l,t,f],[r,t,f],[r,t,k],[l,t,k],[0,1,0],color);
  quad(out, [l,b,k],[r,b,k],[r,b,f],[l,b,f],[0,-1,0],color);
}

export function gable(out, x, bottom, peak, z, width, depth, color) {
  const l=x-width/2, r=x+width/2, f=z-depth/2, k=z+depth/2;
  const a=[l,bottom,f], b=[r,bottom,f], c=[x,peak,f];
  const d=[l,bottom,k], e=[r,bottom,k], g=[x,peak,k];
  triangle(out,b,a,c,color);
  triangle(out,d,e,g,color);
  quad(out,a,d,g,c,[-.75,.66,0],color);
  quad(out,e,b,c,g,[.75,.66,0],color);
  quad(out,d,a,b,e,[0,-1,0],color);
}

export function slopedBeam(out, [x1,y1,z], [x2,y2], thickness, depth, color) {
  const dx=x2-x1, dy=y2-y1, length=Math.hypot(dx,dy);
  const normal=[-dy/length,dx/length,0];
  const tx=normal[0]*thickness/2, ty=normal[1]*thickness/2;
  const front=z-depth/2, back=z+depth/2;
  const a=[x1-tx,y1-ty,front], b=[x2-tx,y2-ty,front], c=[x2+tx,y2+ty,front], d=[x1+tx,y1+ty,front];
  const e=[a[0],a[1],back], f=[b[0],b[1],back], g=[c[0],c[1],back], h=[d[0],d[1],back];
  quad(out,a,b,c,d,[0,0,-1],color);
  quad(out,f,e,h,g,[0,0,1],color);
  quad(out,d,c,g,h,normal,color);
  quad(out,e,f,b,a,normal.map(value=>-value),color);
  quad(out,e,a,d,h,[-dx/length,-dy/length,0],color);
  quad(out,b,f,g,c,[dx/length,dy/length,0],color);
}

export function panel(out, [x,y,z], width, height, facing = 0) {
  const w=width/2, h=height/2;
  if (facing === 'positiveZ') {
    quad(out,[x+w,y-h,z],[x-w,y-h,z],[x-w,y+h,z],[x+w,y+h,z],[0,0,1],palette.white);
    return;
  }
  const points = facing === 0
    ? [[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z]]
    : [[x,y-h,z+facing*w],[x,y-h,z-facing*w],[x,y+h,z-facing*w],[x,y+h,z+facing*w]];
  quad(out, ...points, facing === 0 ? [0,0,-1] : [-facing,0,0], palette.white);
}

export function createSceneBuilder(renderer) {
  const vertices = [];
  const surfaces = [];
  const walls = [];
  const mesh = data => renderer.mesh(new Float32Array(data));
  const block = (...args) => box(vertices, ...args);
  const solid = (x,z,width,depth) => walls.push({ x,z,width,depth });
  function wall(x, y, z, width, height, depth, color) {
    block(x,y,z,width,height,depth,color);
    solid(x,z,width,depth);
  }
  function surface(data, texture, material) {
    surfaces.push({ shape: mesh(data), texture, material });
  }
  return { block, wall, solid, mesh, surface, walls,
    gable: (...args) => gable(vertices, ...args),
    slopedBeam: (...args) => slopedBeam(vertices, ...args),
    finish: () => ({ base: mesh(vertices), surfaces, walls }),
  };
}
