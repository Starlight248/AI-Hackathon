import { palette } from './geometry.js';
import { lettering, sign } from './materials.js';

const SHOW_PEDESTAL_LABELS = true;
const pedestalHeightScale = .75;
export const pedestalTop = (1.025 + .065 / 2) * pedestalHeightScale;

export function pedestalPositions({ near, far, z: centerZ }, inner, outside) {
  const alongSideWalls = [.22, .50, .78].map(fraction => inner + (outside - inner) * fraction);
  const [backLeftZ, backCenterZ, backRightZ] = [.22, .50, .78].map(fraction => near + (far - near) * fraction);
  const wallOffset = 1.55;

  // In Gallery B, visitors enter facing -X, with the low-Z wall on their left.
  return [
    ...alongSideWalls.map(x => ({ x, z: near + wallOffset, facing: 'positiveZ' })),
    { x: -38, z: backLeftZ, facing: -1 },
    { x: outside + wallOffset, z: backCenterZ, facing: -1, depthScale: 1.5 },
    { x: -38, z: backRightZ, facing: -1 },
    ...[...alongSideWalls].reverse().map(x => ({ x, z: far - wallOffset, facing: 0 })),
    ...[-33, -48].map(x => ({ x, z: centerZ, facing: -1 })),
  ].map(pedestal => {
    const alongX = pedestal.facing !== -1;
    const baseDepth = alongX ? 2.13 : 2.67;
    return { ...pedestal, width: alongX ? 2.67 : 2.13, baseDepth };
  });
}

export function buildPedestals(scene, renderer, gallery) {
  const { floor } = gallery;
  for (const [index, { x, z, facing, width, baseDepth, depthScale = 1 }] of gallery.pedestals.entries()) {
    const pedestal = index + 1;
    const exhibits = gallery.exhibits.filter(exhibit => exhibit.pedestal === pedestal);
    const floorExhibit = exhibits.find(exhibit => exhibit.floorFootprint);
    if (floorExhibit) {
      const [exhibitWidth, exhibitDepth] = floorExhibit.floorFootprint;
      scene.solid(floorExhibit.x, floorExhibit.z, exhibitWidth, exhibitDepth);
      if (SHOW_PEDESTAL_LABELS) {
        sign(scene, renderer, [floorExhibit.x + exhibitWidth / 2 + .025, floor + .14, floorExhibit.z],
          2.45, .26, [lettering.large(floorExhibit.title, 54)], -1);
      }
      continue;
    }
    const alongX = facing !== -1;
    const depth = baseDepth * depthScale;
    scene.solid(x, z, width, depth);
    scene.block(x, floor + .46 * pedestalHeightScale, z, width - .28, .92 * pedestalHeightScale, (baseDepth - .28) * depthScale, palette.shadow);
    scene.block(x, floor + .075 * pedestalHeightScale, z, width, .15 * pedestalHeightScale, depth, palette.walnut);
    scene.block(x, floor + .965 * pedestalHeightScale, z, width, .09 * pedestalHeightScale, depth, palette.brass);
    scene.block(x, floor + 1.025 * pedestalHeightScale, z, width, .065 * pedestalHeightScale, depth, palette.ivory);

    if (SHOW_PEDESTAL_LABELS && exhibits.length) {
      const faceOffset = .94;
      const labelX = alongX ? x : x + faceOffset;
      const labelZ = alongX ? z + (facing === 'positiveZ' ? faceOffset : -faceOffset) : z;
      const keepNumber = pedestal === 8;
      const multiple = exhibits.length > 1;
      const lines = keepNumber ? [lettering.large('08', 190)] :
        exhibits.map(exhibit => lettering.large(exhibit.title, multiple ? 29 : 62));
      const labelY = floor + (multiple ? .53 : .67) * pedestalHeightScale;
      sign(scene, renderer, [labelX, labelY, labelZ], keepNumber ? 1.14 : 2.1,
        (multiple ? .72 : .42) * pedestalHeightScale, lines, facing);
    }
  }
}
