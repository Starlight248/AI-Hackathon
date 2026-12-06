import { createRenderer, fetchExhibit } from './gl.js';
import { material } from './materials.js';

export function createExhibitPreview(canvas, flip, status) {
  let renderer;
  let pending;
  let model;
  let showBack = false;

  function draw() {
    if (!model || !canvas.clientWidth) return;
    renderer.begin({ x: 0, y: .06, z: 1.05, yaw: Math.PI, pitch: -.055 });
    const angle = showBack ? Math.PI : 0;
    for (const { shape, texture, alpha } of [...model.opaque, ...model.transparent]) {
      renderer.draw(shape, [0, 0, 0], angle, 1, texture, material.artifact, alpha);
    }
  }

  flip.addEventListener('click', () => {
    showBack = !showBack;
    flip.setAttribute('aria-pressed', String(showBack));
    draw();
  });
  canvas.addEventListener('webglcontextlost', () => {
    flip.disabled = true;
    status.textContent = 'The 3D preview is unavailable.';
  });
  new ResizeObserver(draw).observe(canvas);

  return async function show() {
    showBack = false;
    flip.setAttribute('aria-pressed', 'false');
    if (model) {
      draw();
      return;
    }
    flip.disabled = true;
    status.textContent = 'Loading 3D preview…';
    try {
      renderer ??= createRenderer(canvas, [.08, .12, .1, 1]);
      pending ??= fetchExhibit('hang-tuah', renderer);
      model = await pending;
      status.textContent = '';
      flip.disabled = false;
      draw();
    } catch (error) {
      console.error(error);
      pending = undefined;
      status.textContent = 'The 3D preview could not load. Close and reopen the exhibit to try again.';
    }
  };
}
