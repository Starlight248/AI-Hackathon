import { exhibitActivities, galleryExhibits } from './src/gallery-exhibits.js';

export const museumModels = new Map([
  ['bird-guide', new URL('../Bird/assets/bird.glb', import.meta.url)],
  ...galleryExhibits.map(({ id, filename, assetPath }) => [id, new URL(assetPath ?? '../Asset/' + filename, import.meta.url)]),
]);

export const activityFiles = [
  ...Object.values(exhibitActivities).map(({ page }) => page),
  'HeritageVerse-3-Exhibits/activity-back.js',
  'Bird/vendor/three/three.module.js', 'Bird/vendor/three/three.core.js',
  'Bird/vendor/three/addons/controls/OrbitControls.js',
];

export const museumFiles = [
  'index.html', 'styles.css', 'scene-config.json', 'src/museum.js', 'src/layout.js', 'src/level.js', 'src/gl.js',
  'src/geometry.js', 'src/materials.js', 'src/doors.js', 'src/exterior.js', 'src/lobby.js', 'src/gallery.js', 'src/stairs.js',
  'src/coordinates.js', 'src/pedestals.js', 'src/gallery-exhibits.js', 'src/exhibit-preview.js',
  'src/bird-follower.js', 'src/bird-chat.js', 'src/hang-tuah.js', 'src/guide-knowledge.js',
];
