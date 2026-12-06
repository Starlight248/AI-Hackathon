import sceneConfig from '../scene-config.json' with { type: 'json' };
import { galleryExhibits } from './gallery-exhibits.js';
import { pedestalPositions, pedestalTop } from './pedestals.js';

export const areaMultiplier = 4.5;
export const buildingHeightScale = sceneConfig.building.heightScale;
export const entrance = {
  z: 14, floor: 1.68, halfDoor: 1.63,
  bays: [
    { id: 'entrance', x: -4.6, title: 'Main Entrance' },
    { id: 'tickets', x: 0, title: 'Ticket Counter' },
    { id: 'closed', x: 4.6, title: 'Closed' },
  ],
};
export const lobby = { halfWidth: sceneConfig.lobby.width / 2, height: 10.2, start: entrance.z, upperRise: 4.95, upperWalkway: 2 };
lobby.end = lobby.start + sceneConfig.lobby.depth;
export const lobbyGuide = { x: -2.1, z: lobby.start + 4.7, size: 1.35, reach: 3.2 };
const galleryCenter = (lobby.start + lobby.end) / 2;
export const galleryDimensions = {
  width: sceneConfig.gallery.width, halfDepth: sceneConfig.gallery.depth / 2,
  halfDoor: 1.6,
};
const galleryPortalOffset = galleryDimensions.halfDepth * .7;

const galleryPlans = [
  { id: 'A', side: 1, level: 1, open: false },
  { id: 'B', side: -1, level: 1, open: true },
  { id: 'C', side: -1, level: 2, open: false },
  { id: 'D', side: 1, level: 2, open: false },
];

export const galleries = galleryPlans.map(plan => ({
  ...plan,
  name: 'Gallery ' + plan.id,
  z: galleryCenter,
  floor: entrance.floor + (plan.level - 1) * lobby.upperRise,
  near: galleryCenter - galleryDimensions.halfDepth,
  far: galleryCenter + galleryDimensions.halfDepth,
  portals: [
    { id: plan.id + '-entrance', role: 'entrance', z: galleryCenter - galleryPortalOffset },
    { id: plan.id + '-exit', role: 'exit', z: galleryCenter + galleryPortalOffset },
  ],
})).map(gallery => {
  if (gallery.id !== 'B') return { ...gallery, pedestals: [], exhibits: [] };
  const inner = gallery.side * lobby.halfWidth;
  const outside = gallery.side * (lobby.halfWidth + galleryDimensions.width);
  const pedestals = pedestalPositions(gallery, inner, outside);
  const exhibits = galleryExhibits.map(exhibit => {
    const { x, z, facing } = pedestals[exhibit.pedestal - 1];
    const rotation = facing === -1 ? Math.PI / 2 : facing === 0 ? Math.PI : 0;
    const scale = exhibit.scale ?? 1;
    const floorFootprint = exhibit.floorFootprint?.map(dimension => dimension * scale);
    return {
      ...exhibit, x: exhibit.centerX ?? x, z: z + (exhibit.offsetZ ?? 0), rotation,
      size: exhibit.size * scale, floorFootprint,
      height: gallery.floor + (floorFootprint ? 0 : pedestalTop),
    };
  });
  return { ...gallery, pedestals, exhibits };
});

export const exhibits = galleries.filter(gallery => gallery.open).flatMap(gallery => gallery.exhibits);
const groundGalleries = galleries.filter(gallery => gallery.level === 1);
export const openGallery = groundGalleries.find(gallery => gallery.open);

export function galleryAt(x, z) {
  return groundGalleries.find(gallery => gallery.open &&
    x * gallery.side > lobby.halfWidth && Math.abs(x) < lobby.halfWidth + galleryDimensions.width &&
    z > gallery.near && z < gallery.far);
}

export function nearbyPortal(x, z) {
  for (const gallery of groundGalleries) {
    if (Math.abs(lobby.halfWidth - x * gallery.side) >= 2.4) continue;
    const portal = gallery.portals.find(door => Math.abs(z - door.z) < galleryDimensions.halfDoor + .6);
    if (portal) return { gallery, portal };
  }
}

export const lobbyStairs = {
  z: lobby.end - 3.32, width: 2.46, landingHalfWidth: .8, landingRise: .75,
  sideRisers: 23, frontRisers: 5, frontTread: .31,
};
export const landingEdge = lobby.halfWidth - lobby.upperWalkway;
export const stairBarrierZ = lobbyStairs.z - lobbyStairs.width/2 - lobbyStairs.frontRisers*lobbyStairs.frontTread - .34;

export const steps = { start: 6, run: .7, rise: .14, count: 12, halfWidth: 9.4 };
export function groundHeight(z) {
  const count = Math.floor((z - steps.start) / steps.run) + 1;
  return Math.min(steps.count, Math.max(0, count)) * steps.rise;
}
