import { createSceneBuilder } from './geometry.js';
import { createMaterials } from './materials.js';
import { buildExterior } from './exterior.js';
import { buildLobby } from './lobby.js';
import { buildGallery } from './gallery.js';
import { buildDoor, doorBlocks, gates } from './doors.js';
import { entrance, galleries, galleryAt, lobby, steps } from './layout.js';

export function createLevel(renderer) {
  const scene=createSceneBuilder(renderer);
  const textures=createMaterials(renderer);
  buildExterior(scene,renderer,textures);
  buildLobby(scene,renderer,textures);
  galleries.forEach(gallery=>buildGallery(scene,renderer,textures,gallery));
  const doors=gates.map(gate=>buildDoor(scene,gate,textures));
  return { ...scene.finish(), doors };
}

export function passable(x,z,walls,doorStates) {
  const radius=.24;
  const courtyard=z>=-2.4 && z<entrance.z && Math.abs(x)<steps.halfWidth-radius;
  const inside=z>=lobby.start && z<lobby.end && Math.abs(x)<=lobby.halfWidth;
  if (!courtyard && !inside && !galleryAt(x,z)) return false;
  if (gates.some(gate=>doorBlocks(gate,x,z,doorStates.get(gate.id) ?? 0))) return false;
  return !walls.some(wall=>
    Math.abs(x-wall.x)<wall.width/2+radius && Math.abs(z-wall.z)<wall.depth/2+radius);
}
