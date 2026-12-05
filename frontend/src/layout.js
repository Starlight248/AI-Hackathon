export const entrance = { z: 4.7, halfWidth: 1.18 };
export const corridor = { halfWidth: 3.35, end: 29.5 };
export const galleryDimensions = { halfDoor: 1.24, halfDepth: 3.625, outerWall: 13.8 };

const galleryPlans = [
  {
    number: '01',
    side: -1,
    z: 9.5,
    open: true,
    title: '风筝与陀螺',
    signTitle: 'Kite & Spinning Top',
    exhibits: [
      {
        id: 'wau', offsetZ: -1.72, size: 1.92, title: 'Wau Bulan', subtitle: '月亮风筝',
        text: '月亮风筝得名于下缘的新月形尾翼。看看竹骨撑起的翼面，以及两侧互相呼应的剪纸纹样。',
      },
      {
        id: 'gasing', offsetZ: 1.64, size: 1.7, title: 'Gasing', subtitle: '马来陀螺',
        text: '玩家把绳索缠在陀螺上，抛出时拉开，让陀螺持续旋转。展台上的模型也保留了发射用的绳索。',
      },
    ],
  },
  { number: '02', side: 1, z: 15.1, open: false, exhibits: [] },
  { number: '03', side: -1, z: 20.7, open: false, exhibits: [] },
  { number: '04', side: 1, z: 26.3, open: false, exhibits: [] },
];

export const galleries = galleryPlans.map(plan => ({
  ...plan,
  near: plan.z - galleryDimensions.halfDepth,
  far: plan.z + galleryDimensions.halfDepth,
  exhibits: plan.exhibits.map(exhibit => ({
    ...exhibit,
    x: plan.side * 9.55,
    z: plan.z + exhibit.offsetZ,
    height: 1.02,
    rotation: -plan.side * Math.PI / 2,
  })),
}));

const openGalleries = galleries.filter(gallery => gallery.open);
export const exhibits = openGalleries.flatMap(gallery => gallery.exhibits);
export const firstOpenGallery = openGalleries[0];

export function galleryAt(x, z, margin = 0) {
  return openGalleries.find(gallery => (
    x * gallery.side > corridor.halfWidth + margin &&
    Math.abs(x) < galleryDimensions.outerWall &&
    z > gallery.near && z < gallery.far
  ));
}

export function nearbyClosedGallery(x, z) {
  return galleries.find(gallery => !gallery.open && x * gallery.side > 1.45 && Math.abs(z - gallery.z) < 1.35);
}
