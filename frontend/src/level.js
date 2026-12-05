import { corridor, entrance, galleries, galleryAt, galleryDimensions } from './layout.js';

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

function sign(renderer, position, width, height, lines, side = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round(768 * height / width);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#222c27';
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
  const points = side !== 0
    ? [[x,y-h,z+side*w],[x,y-h,z-side*w],[x,y+h,z-side*w],[x,y+h,z+side*w]]
    : [[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z]];
  const vertices = [];
  quad(vertices, ...points, side !== 0 ? [-side,0,0] : [0,0,-1], [1,1,1]);
  return { shape: renderer.mesh(new Float32Array(vertices)), texture: renderer.texture(canvas) };
}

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

  const { halfWidth, end } = corridor;
  const { halfDoor, outerWall } = galleryDimensions;

  function corridorWall(side, start, finish) {
    const depth = finish - start;
    const center = (start + finish) / 2;
    wall(side * halfWidth, 1.72, center, .32, 3.44, depth, tones.plaster);
    add(side * (halfWidth - .19), .51, center, .075, 1.02, depth, tones.teal);
    add(side * (halfWidth - .235), 1.02, center, .04, .065, depth, tones.gold);
  }

  function galleryDoor({ side, z, number, open }) {
    const frame = side * (halfWidth - .225);
    for (const edge of [-1, 1]) add(frame, 1.39, z + edge * halfDoor, .21, 2.78, .16, tones.walnut);
    add(frame, 2.76, z, .21, .16, 2.64, tones.gold);
    add(side * (halfWidth - .06), .026, z, .95, .051, 2.43, tones.gold);
    if (open) {
      add(side * halfWidth, 3.17, z, .32, .53, halfDoor * 2, tones.plaster);
      label([side * (halfWidth - .196), 3.05, z], 2.15, .42, [
        ['GALLERY ' + number + ' · OPEN', 57, sans, textLight],
      ], side);
    } else {
      add(side * (halfWidth - .25), 1.35, z, .12, 2.65, 2.36, tones.walnut);
      for (const dz of [-.9, 0, .9]) add(side * (halfWidth - .32), 1.36, z + dz, .032, 2.43, .025, tones.gold);
      label([side * (halfWidth - .344), 1.67, z], 1.72, .61, [
        ['Gallery ' + number, 65, serif, textLight],
        ['Coming soon', 55, sans, textGold],
      ], side);
    }
  }

  function buildCorridor() {
    const depth = end - front;
    const center = (end + front) / 2;
    add(0, -.1, center, halfWidth * 2, .2, depth, tones.stone);
    add(0, .028, center, 1.64, .012, depth - .8, tones.carpet);
    for (const x of [-.76, .76]) add(x, .04, center, .025, .006, depth - .9, tones.gold);
    add(0, 3.55, center, halfWidth * 2 + .2, .24, depth, tones.dark);
    wall(0, 1.72, end, halfWidth * 2, 3.44, .32, tones.plaster);
    for (const side of [-1, 1]) {
      let start = front;
      for (const gallery of galleries) {
        if (!gallery.open || gallery.side !== side) continue;
        corridorWall(side, start, gallery.z - halfDoor);
        start = gallery.z + halfDoor;
      }
      corridorWall(side, start, end);
    }
    for (const gallery of galleries) {
      galleryDoor(gallery);
      const sconce = -gallery.side;
      add(sconce * (halfWidth - .26), 2.33, gallery.z, .087, .39, .15, tones.bright);
      add(sconce * (halfWidth - .315), 2.10, gallery.z, .10, .062, .30, tones.gold);
    }
    for (const z of [6.2,9.5,12.3,15.1,17.9,20.7,23.5,26.3,29]) {
      add(0, 3.39, z, halfWidth * 2 - .17, .11, .12, tones.walnut);
      add(0, 3.30, z, 1.34, .052, .16, tones.bright);
    }
  }

  function buildGallery({ side, z, near, far, open, number, signTitle, exhibits }) {
    const width = outerWall - halfWidth;
    const centerX = side * (halfWidth + outerWall) / 2;
    const depth = far - near;
    add(centerX, -.1, z, width, .2, depth, tones.stone);
    add(centerX, 3.59, z, width, .24, depth, tones.dark);
    for (const edge of [near, far]) {
      wall(centerX, 1.75, edge, width, 3.5, .28, tones.plaster);
      if (!open) continue;
      const trim = edge < z ? .17 : -.17;
      add(centerX, .52, edge + trim, width, 1.04, .08, tones.teal);
      add(centerX, 1.05, edge + trim, width, .074, .10, tones.gold);
    }
    wall(side * outerWall, 1.75, z, .28, 3.5, depth, tones.teal);
    if (!open) return;

    add(side * (outerWall - .16), 1.07, z, .08, .065, depth, tones.gold);
    label([side * (outerWall - .211), 2.25, z], 3.42, 1.18, [
      ['GALLERY ' + number, 34, sans, textGold],
      [signTitle, 69, serif, textLight],
      [exhibits.map(exhibit => exhibit.title.toUpperCase()).join('   /   '), 27, sans, textGold],
    ], side);
    for (const row of [z - 2.4, z, z + 2.4]) {
      add(centerX, 3.43, row, width, .11, .12, tones.walnut);
      add(centerX, 3.36, row, 3.36, .045, .12, tones.bright);
    }
    for (const exhibit of exhibits) {
      const { x, z: displayZ, title } = exhibit;
      wall(x, .46, displayZ, 1.44, .92, 1.68, tones.dark);
      add(x, .062, displayZ, 1.64, .124, 1.84, tones.teal);
      add(x, .945, displayZ, 1.58, .05, 1.81, tones.gold);
      add(x, .995, displayZ, 1.60, .05, 1.83, tones.stone);
      label([x - side * .731, .72, displayZ], 1.37, .38, [[title, 92, serif, textLight]], side);
    }
  }

  buildCorridor();
  galleries.forEach(buildGallery);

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
  const courtyard = z >= -2.4 && z < entrance.z && Math.abs(x) <= 5.4;
  const hall = z >= entrance.z && z < corridor.end && Math.abs(x) <= corridor.halfWidth;
  if (!courtyard && !hall && !galleryAt(x, z)) return false;
  if (doorOpen < .88 && Math.abs(z-entrance.z) < .16+radius && Math.abs(x) < entrance.halfWidth+radius) return false;
  return !walls.some(wall =>
    Math.abs(x-wall.x) < wall.width/2+radius && Math.abs(z-wall.z) < wall.depth/2+radius);
}
