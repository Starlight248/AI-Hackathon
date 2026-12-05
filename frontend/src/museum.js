import { createRenderer, fetchExhibit } from './gl.js';
import { entrance, exhibits, firstOpenGallery, galleryAt, nearbyClosedGallery } from './layout.js';
import { createLevel, passable } from './level.js';

const byId = id => document.getElementById(id);
const canvas = byId('scene');
const message = byId('message');
const place = byId('location');
const action = byId('interact');
const actionLabel = byId('action-label');
const exhibitDialog = byId('exhibit');
const moveKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const spawn = { x: 0, z: 0, yaw: 0, pitch: 0 };
const eye = { ...spawn };
const keys = new Set();
const touchKeys = new Map();
let doorTarget = 0;
let door = 0;
let activeAction;
let lastPrompt = '';
let lastFrame = performance.now();
let drag;

function rotate(dx, dy) {
  eye.yaw = (eye.yaw + dx) % (Math.PI * 2);
  eye.pitch = Math.max(-1.12, Math.min(1.12, eye.pitch + dy));
}

function reset() {
  Object.assign(eye, spawn);
  door = doorTarget = 0;
  keys.clear();
  touchKeys.clear();
  canvas.focus({ preventScroll: true });
}

function readExhibit(exhibit) {
  keys.clear();
  touchKeys.clear();
  byId('exhibit-subtitle').textContent = exhibit.subtitle;
  byId('exhibit-title').textContent = exhibit.title;
  byId('exhibit-text').textContent = exhibit.text;
  exhibitDialog.showModal();
}

function controls(frameTime, walls) {
  const pressed = key => keys.has(key) || touchKeys.has(key);
  const yawInput = Number(pressed('ArrowRight')) - Number(pressed('ArrowLeft'));
  const pitchInput = Number(pressed('ArrowUp')) - Number(pressed('ArrowDown'));
  rotate(yawInput * frameTime * 1.65, pitchInput * frameTime * 1.35);
  const forward = Number(pressed('KeyW')) - Number(pressed('KeyS'));
  const strafe = Number(pressed('KeyD')) - Number(pressed('KeyA'));
  if (!forward && !strafe) return;
  const stride = frameTime * 3.05 / Math.hypot(forward, strafe);
  const sx = Math.sin(eye.yaw), cz = Math.cos(eye.yaw);
  const x = eye.x + stride*(sx*forward + cz*strafe);
  const z = eye.z + stride*(cz*forward - sx*strafe);
  if (passable(x, eye.z, walls, door)) eye.x = x;
  if (passable(eye.x, z, walls, door)) eye.z = z;
}

function prompt(text, label, callback) {
  activeAction = callback;
  const signature = text + '|' + label;
  if (signature === lastPrompt) return;
  lastPrompt = signature;
  message.textContent = text;
  action.hidden = !label;
  actionLabel.textContent = label || '';
}

function updateHud(modelErrors) {
  if (eye.z < entrance.z) {
    place.textContent = '博物馆入口';
    if (doorTarget) {
      prompt(door < .88 ? '大门正在打开。' : '大门已打开，向前进入博物馆。');
    } else if (Math.abs(eye.x) < 1.85 && entrance.z - eye.z < 2.7) {
      prompt('博物馆大门', '打开大门', () => { doorTarget = 1; });
    } else {
      prompt('向前走到大门，按 E 开门。');
    }
    return;
  }
  const currentGallery = galleryAt(eye.x, eye.z, .25);
  if (currentGallery) {
    place.textContent = '展室 ' + currentGallery.number + ' · ' + currentGallery.title;
    const nearby = currentGallery.exhibits.find(exhibit => Math.hypot(exhibit.x-eye.x, exhibit.z-eye.z) < 2.25);
    if (nearby) {
      prompt(nearby.title + ' · ' + nearby.subtitle, '阅读展签', () => readExhibit(nearby));
    } else {
      const hasModelError = currentGallery.exhibits.some(exhibit => modelErrors.has(exhibit.id));
      prompt(hasModelError ? '部分展品模型加载失败，仍可走近阅读展签。' : '走近展台，按 E 阅读展签。');
    }
    return;
  }
  place.textContent = '博物馆走廊';
  const sealed = nearbyClosedGallery(eye.x, eye.z);
  if (sealed) {
    prompt('展室 ' + sealed.number + ' · Coming soon');
  } else if (firstOpenGallery) {
    const side = firstOpenGallery.side < 0 ? '左' : '右';
    prompt('展室 ' + firstOpenGallery.number + ' 已开放，入口在走廊' + side + '侧。');
  } else {
    prompt('展室暂未开放。');
  }
}

function attachControls() {
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || exhibitDialog.open) return;
    if (event.code === 'KeyE') {
      if (!event.repeat) activeAction?.();
      return;
    }
    if (!moveKeys.has(event.code)) return;
    event.preventDefault();
    keys.add(event.code);
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => {
    keys.clear();
    touchKeys.clear();
    drag = undefined;
  });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    canvas.focus({ preventScroll: true });
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  window.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (!event.buttons) {
      drag = undefined;
      return;
    }
    rotate((event.clientX-drag.x)*.005, (drag.y-event.clientY)*.004);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  function releasePointer(event) {
    if (drag?.id === event.pointerId) drag = undefined;
    for (const [key, pointerId] of touchKeys) {
      if (pointerId === event.pointerId) touchKeys.delete(key);
    }
  }
  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);
  for (const button of document.querySelectorAll('[data-move]')) {
    const key = button.dataset.move;
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      touchKeys.set(key, event.pointerId);
    });
  }
  action.addEventListener('click', () => activeAction?.());
  byId('reset').addEventListener('click', reset);
  exhibitDialog.addEventListener('close', () => canvas.focus({ preventScroll: true }));
}

function start() {
  const renderer = createRenderer(canvas);
  const level = createLevel(renderer);
  const models = new Map();
  const modelErrors = new Set();
  let redraw = true;
  new ResizeObserver(() => { redraw = true; }).observe(canvas);
  // Load models in the background while visitors approach the entrance.
  for (const exhibit of exhibits) {
    fetchExhibit(exhibit.id, renderer).then(model => {
      models.set(exhibit.id, model);
      redraw = true;
    }).catch(error => {
      console.error(error);
      modelErrors.add(exhibit.id);
    });
  }
  attachControls();
  function draw() {
    renderer.begin(eye);
    renderer.draw(level.base);
    const eased = door*door*(3-2*door);
    for (const leaf of level.doors) {
      renderer.draw(leaf.shape, [leaf.side*entrance.halfWidth,0,entrance.z], leaf.side*eased*1.57);
    }
    for (const plaque of level.signs) renderer.draw(plaque.shape, undefined, 0, 1, plaque.texture, 1);
    if (eye.z > entrance.z) {
      for (const exhibit of exhibits) {
        const model = models.get(exhibit.id);
        if (!model) continue;
        const y = exhibit.height - model.bottom*exhibit.size;
        renderer.draw(model.shape, [exhibit.x,y,exhibit.z], exhibit.rotation, exhibit.size, model.texture, 2);
      }
    }
  }
  const drawn = { ...eye, door: -1, density: 0 };
  function frame(now) {
    const elapsed = Math.min(.15, (now-lastFrame)/1000);
    lastFrame = now;
    door = Math.min(doorTarget, door + elapsed*1.04);
    if (!exhibitDialog.open && (keys.size || touchKeys.size)) {
      const steps = Math.ceil(elapsed/.032);
      for (let step = 0; step < steps; step++) controls(elapsed/steps, level.walls);
    }
    updateHud(modelErrors);
    if (redraw || drawn.x !== eye.x || drawn.z !== eye.z || drawn.yaw !== eye.yaw ||
      drawn.pitch !== eye.pitch || drawn.door !== door || drawn.density !== devicePixelRatio) {
      draw();
      Object.assign(drawn, eye, { door, density: devicePixelRatio });
      redraw = false;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function unavailable() {
  byId('unavailable').hidden = false;
  byId('notice').hidden = true;
  byId('reload').onclick = () => window.location.reload();
}

canvas.addEventListener('webglcontextlost', unavailable);
try {
  start();
} catch (error) {
  console.error(error);
  unavailable();
}
