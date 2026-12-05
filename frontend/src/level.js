const tones = {
  stone: [.56, .49, .38],
  plaster: [.73, .65, .50],
  dark: [.12, .15, .14],
  timber: [.24, .132, .087],
  walnut: [.30, .168, .105],
  gold: [.76, .54, .28],
  bright: [1, .78, .43],
  teal: [.15, .30, .27],
  carpet: [.29, .12, .087],
  greenery: [.16, .27, .23],
};

function quad(output, a, b, c, d, normal, color) {
  for (const [point, uv] of [[a,[0,1]], [b,[1,1]], [c,[1,0]], [a,[0,1]], [c,[1,0]], [d,[0,0]]]) {
    output.push(...point, ...normal, ...uv, ...color);
  }
}

function box(output, x, y, z, width, height, depth, color) {
  const l = x-width/2, r = x+width/2, b = y-height/2, t = y+height/2;
  const f = z-depth/2, k = z+depth/2;
  quad(output, [l,b,f], [r,b,f], [r,t,f], [l,t,f], [0,0,-1], color);
  quad(output, [r,b,k], [l,b,k], [l,t,k], [r,t,k], [0,0,1], color);
  quad(output, [l,b,k], [l,b,f], [l,t,f], [l,t,k], [-1,0,0], color);
  quad(output, [r,b,f], [r,b,k], [r,t,k], [r,t,f], [1,0,0], color);
  quad(output, [l,t,f], [r,t,f], [r,t,k], [l,t,k], [0,1,0], color);
  quad(output, [l,b,k], [r,b,k], [r,b,f], [l,b,f], [0,-1,0], color);
}

function sign(renderer, position, width, height, lines, side = false, background = '#222c27') {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round(768 * height / width);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const inset = Math.max(7, Math.round(canvas.height * .06));
  ctx.strokeStyle = '#b18a55';
  ctx.lineWidth = 3;
  ctx.strokeRect(inset, inset, canvas.width-inset*2, canvas.height-inset*2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach(([text, size, font, shade], index) => {
    ctx.fillStyle = shade;
    ctx.font = size + 'px ' + font;
    ctx.fillText(text, canvas.width / 2, canvas.height * (index + 1) / (lines.length + 1), canvas.width - inset*6);
  });
  const [x,y,z] = position, w = width/2, h = height/2;
  const points = side
    ? [[x,y-h,z+w],[x,y-h,z-w],[x,y+h,z-w],[x,y+h,z+w]]
    : [[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z]];
  const vertices = [];
  quad(vertices, ...points, side ? [-1,0,0] : [0,0,-1], [1,1,1]);
  return { shape: renderer.mesh(new Float32Array(vertices)), texture: renderer.texture(canvas) };
}

export const entrance = { z: 4.7, halfWidth: 1.18 };
export const portals = [9.5, 15.1, 20.7, 26.3];
export const gallery = { wall: 3.35, halfDoor: 1.24, end: 13.8, near: 5.9, far: 13.15 };
export const exhibits = [
  { id: 'wau', x: 9.55, z: 11.22, height: 1.02, size: 1.92, rotation: -Math.PI/2, title: 'Wau Bulan', subtitle: '月亮风筝', text: '月亮风筝得名于下缘的新月形尾翼。看看竹骨撑起的翼面，以及两侧互相呼应的剪纸纹样。' },
  { id: 'gasing', x: 9.55, z: 7.86, height: 1.02, size: 1.7, rotation: -Math.PI/2, title: 'Gasing', subtitle: '马来陀螺', text: '玩家把绳索缠在陀螺上，抛出时拉开，让陀螺持续旋转。展台上的模型也保留了发射用的绳索。' },
];

export function createLevel(renderer) {
  const base = [];
  const signs = [];
  const walls = [];
  const add = (...args) => box(base, ...args);
  const solid = (x, z, width, depth) => walls.push({ x, z, width, depth });
  const wall = (x, y, z, width, height, depth, color) => {
    add(x,y,z,width,height,depth,color);
    solid(x,z,width,depth);
  };
  const label = (...args) => signs.push(sign(renderer, ...args));
  const textGold = '#eed6a9', textLight = '#fbf0d6';
  const serif = 'Georgia, serif', sans = 'Segoe UI, sans-serif';

  // Exterior courtyard and the facade.
  add(0,-.165,1,27,.27,18,tones.greenery);
  add(0,-.12,.35,5.4,.24,8.7,tones.stone);
  add(0,.028,1.45,2.48,.006,6.5,tones.carpet);
  for (const x of [-1.17,1.17]) add(x,.034,1.45,.026,.006,6.46,tones.gold);
  for (const x of [-4.2,4.2]) {
    add(x,.3,2.8,1.2,.6,1.2,tones.stone);
    for (const [dx,dz,h] of [[-.25,-.23,.76],[.15,0,1.08],[.31,.24,.8],[-.19,.22,.9]]) {
      add(x+dx,h/2+.58,2.8+dz,.3,h,.3,tones.greenery);
    }
  }
  const front = entrance.z;
  for (const direction of [-1,1]) {
    const wing = direction*3.47;
    wall(wing,2.16,front,4.57,4.32,.42,tones.plaster);
    add(wing,1.13,front-.225,4.54,.092,.045,tones.gold);
    add(wing,.50,front-.24,4.54,1,.075,tones.teal);
    for (const offset of [1.44,4.67]) {
      add(direction*offset,2.08,front-.28,.36,4.16,.23,tones.stone);
      add(direction*offset,3.97,front-.39,.54,.26,.22,tones.gold);
      add(direction*offset,.19,front-.39,.56,.38,.24,tones.stone);
    }
    add(direction*1.68,2.53,front-.44,.17,.54,.10,tones.dark);
    add(direction*1.68,2.55,front-.51,.073,.37,.057,tones.bright);
  }
  add(0,3.57,front,2.39,1.5,.43,tones.dark);
  add(0,4.32,front-.21,11.62,.18,.45,tones.gold);
  add(0,2.84,front-.27,2.9,.15,.23,tones.gold);
  label([0,3.58,front-.231], 2.67,.69, [
    ['HERITAGEVERSE', 94, serif, textLight],
    ['M A L A Y S I A N   H E R I T A G E   M U S E U M', 24, sans, textGold],
  ]);
  add(0,.016,front,2.30,.032,.73,tones.gold);

  // Corridor and the four doorways on its right-hand side.
  const hallEnd = 29.5;
  add(0,-.1,17.1,6.7,.2,25.2,tones.stone);
  add(0,.028,17.1,1.64,.012,24,tones.carpet);
  for (const x of [-.76,.76]) add(x,.04,17.1,.025,.006,23.9,tones.gold);
  add(0,3.55,17.1,6.9,.24,25.2,tones.dark);
  wall(-3.35,1.72,17.1,.32,3.44,25.2,tones.plaster);
  wall(0,1.72,hallEnd,6.7,3.44,.32,tones.plaster);
  add(-3.16,.51,17.1,.075,1.02,25,tones.teal);
  add(-3.115,1.02,17.1,.04,.065,25,tones.gold);
  function rightWall(start, end) {
    const depth = end-start;
    const midpoint = (start+end)/2;
    wall(gallery.wall,1.72,midpoint,.32,3.44,depth,tones.plaster);
    add(3.17,.51,midpoint,.075,1.02,depth,tones.teal);
    add(3.13,1.02,midpoint,.04,.065,depth,tones.gold);
  }
  const first = portals[0], opening = gallery.halfDoor;
  rightWall(4.7,first-opening);
  rightWall(first+opening,hallEnd);
  add(gallery.wall,3.17,first,.32,.53,opening*2,tones.plaster);
  for (const z of portals) {
    const index = portals.indexOf(z);
    for (const side of [-1,1]) add(3.125,1.39,z+side*opening,.21,2.78,.16,tones.walnut);
    add(3.125,2.76,z,.21,.16,2.64,tones.gold);
    add(3.29,.026,z,.95,.051,2.43,tones.gold);
    if (index !== 0) {
      add(3.10,1.35,z,.12,2.65,2.36,tones.walnut);
      for (const dz of [-.9,0,.9]) add(3.03,1.36,z+dz,.032,2.43,.025,tones.gold);
      label([3.006,1.67,z],1.72,.61,[
        ['Gallery 0' + (index+1), 65, serif, textLight],
        ['Coming soon', 55, sans, textGold],
      ], true);
    } else {
      label([3.154,3.05,z],2.15,.42,[
        ['GALLERY 01 · TRADITIONAL CRAFT', 39, sans, textLight],
      ], true);
    }
  }
  for (const z of [6.2,9.5,12.3,15.1,17.9,20.7,23.5,26.3,29]) {
    add(0,3.39,z,6.53,.11,.12,tones.walnut);
    add(0,3.30,z,1.34,.052,.16,tones.bright);
  }
  for (const z of [8.0,14.0,19.5,25.0]) {
    add(-3.09,2.33,z,.087,.39,.15,tones.bright);
    add(-3.035,2.10,z,.10,.062,.30,tones.gold);
  }

  // Gallery 01 has its own room envelope and two pedestals.
  const roomWidth = gallery.end-gallery.wall;
  const roomCenterX = (gallery.wall+gallery.end)/2;
  const roomDepth = gallery.far-gallery.near;
  const roomCenterZ = (gallery.near+gallery.far)/2;
  add(roomCenterX,-.1,roomCenterZ,roomWidth,.2,roomDepth,tones.stone);
  add(roomCenterX,3.59,roomCenterZ,roomWidth,.24,roomDepth,tones.dark);
  for (const z of [gallery.near,gallery.far]) {
    wall(roomCenterX,1.75,z,roomWidth,3.5,.28,tones.plaster);
    const trim = z < roomCenterZ ? .17 : -.17;
    add(roomCenterX,.52,z+trim,roomWidth,1.04,.08,tones.teal);
    add(roomCenterX,1.05,z+trim,roomWidth,.074,.10,tones.gold);
  }
  wall(gallery.end,1.75,roomCenterZ,.28,3.5,roomDepth,tones.teal);
  add(gallery.end-.16,1.07,roomCenterZ,.08,.065,roomDepth,tones.gold);
  label([gallery.end-.211,2.25,roomCenterZ],3.42,1.18,[
    ['GALLERY 01', 34, sans, textGold],
    ['Kite & Spinning Top', 69, serif, textLight],
    ['W A U   B U L A N     /     G A S I N G', 27, sans, textGold],
  ],true);
  for (const z of [7.1,9.52,11.95]) {
    add(roomCenterX,3.43,z,roomWidth,.11,.12,tones.walnut);
    add(roomCenterX,3.36,z,3.36,.045,.12,tones.bright);
  }
  for (const exhibit of exhibits) {
    const { x,z,title } = exhibit;
    wall(x,.46,z,1.44,.92,1.68,tones.dark);
    add(x,.062,z,1.64,.124,1.84,tones.teal);
    add(x,.945,z,1.58,.05,1.81,tones.gold);
    add(x,.995,z,1.60,.05,1.83,tones.stone);
    label([x-.731,.72,z],1.37,.38,[[title, 92, serif, textLight]],true);
  }

  const doors = [];
  for (const side of [-1,1]) {
    const vertices = [];
    const width = 1.165, center = -side*width/2;
    box(vertices,center,1.39,0,width,2.745,.13,tones.walnut);
    for (const y of [.39,1.38,2.38]) {
      box(vertices,center,y,-.075,width-.045,.051,.028,tones.gold);
      box(vertices,center,y,.075,width-.045,.051,.028,tones.gold);
    }
    for (const dx of [-.46,.46]) box(vertices,center+dx,1.39,-.078,.033,2.42,.025,tones.stone);
    for (const face of [-1,1]) box(vertices,center-side*.43,1.24,face*.09,.058,.23,.065,tones.bright);
    doors.push({ side, shape: renderer.mesh(new Float32Array(vertices)) });
  }
  return { base: renderer.mesh(new Float32Array(base)), signs, doors, walls };
}

export function passable(x, z, walls, doorOpen) {
  const radius = .24;
  if (x < -5.45 || x > 15 || z < -2.4 || z > 29.2) return false;
  if (z < entrance.z && Math.abs(x) > 5.4) return false;
  if (z >= entrance.z && x > 3.35 && (z < gallery.near || z > gallery.far)) return false;
  if (z >= entrance.z && x < -3.35) return false;
  if (doorOpen < .88 && Math.abs(z-entrance.z) < .16+radius && Math.abs(x) < entrance.halfWidth+radius) return false;
  return !walls.some(wall =>
    Math.abs(x-wall.x) < wall.width/2+radius && Math.abs(z-wall.z) < wall.depth/2+radius);
}
