import { box, panel, palette } from './geometry.js';
import { entrance, galleries, galleryDimensions, lobby } from './layout.js';
import { material } from './materials.js';

export const gates = [
  { id: 'entrance', x: entrance.bays[0].x, z: entrance.z, floor: entrance.floor, level: 1,
    yaw: 0, halfWidth: entrance.halfDoor, height: 3.3, swing: 1, enabled: true },
  ...galleries.flatMap(gallery => gallery.portals.map(portal => ({
    id: portal.id, x: gallery.side*lobby.halfWidth, z: portal.z, floor: gallery.floor, level: gallery.level,
    yaw: gallery.side*Math.PI/2, swing: portal.role === 'exit' ? -1 : 1,
    halfWidth: galleryDimensions.halfDoor, height: 3.25, enabled: gallery.open,
  }))),
];

export const doorClearance = .88;
const radius = .24;
export function doorBlocks(gate, x, z, progress) {
  if (gate.level !== 1) return false;
  if (gate.enabled && progress >= doorClearance) return false;
  const dx = x - gate.x, dz = z - gate.z;
  const cross = gate.yaw === 0 ? dx : dz;
  const approach = gate.yaw === 0 ? dz : dx;
  return Math.abs(cross) < gate.halfWidth + radius && Math.abs(approach) < .16 + radius;
}

export function buildDoor(scene, gate, textures) {
  const leaves = [-1,1].map(side => {
    const leaf = [], inlay = [];
    const width = gate.halfWidth - .016, center = -side * width / 2;
    const depth=.14, h=gate.height;
    box(leaf,center,h/2,0,width,h,depth,palette.walnut);
    for (const face of [-1,1]) {
      const front = face * .086;
      for (const row of [.10,.43,.79,.966]) box(leaf,center,h*row,front,width-.035,.105,.065,palette.timber);
      for (const edge of [-1,1]) box(leaf,center + edge*(width/2-.085),h/2,front,.12,h-.055,.055,palette.timber);
      box(leaf,center-side*(width*.40),h*.46,face*.15,.06,.32,.10,palette.brass);
      for (const row of [.25,.63,.88]) panel(inlay,[center,h*row,face*.076],width*.77,h*.13);
    }
    const hinge = side * gate.halfWidth;
    return {
      side,
      position: [gate.x + Math.cos(gate.yaw)*hinge, gate.floor, gate.z - Math.sin(gate.yaw)*hinge],
      shape: scene.mesh(leaf), inlay: scene.mesh(inlay),
    };
  });

  return { ...gate, leaves, texture: textures.carving };
}

export function drawDoor(renderer, door, progress) {
  const eased = progress*progress*(3-2*progress);
  for (const leaf of door.leaves) {
    const angle = door.yaw + door.swing*leaf.side*eased*Math.PI/2;
    renderer.draw(leaf.shape,leaf.position,angle);
    renderer.draw(leaf.inlay,leaf.position,angle,1,door.texture,material.finish);
  }
}
