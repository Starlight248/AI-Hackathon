import { createRenderer, fetchExhibit } from './gl.js';
import { doorClearance, drawDoor } from './doors.js';
import { buildingHeightScale, entrance, exhibits, galleryAt, groundHeight, nearbyPortal, openGallery, stairBarrierZ } from './layout.js';
import { createLevel, passable } from './level.js';
import { material } from './materials.js';

const byId = id => document.getElementById(id);
const canvas = byId('scene');
const message = byId('message');
const place = byId('location');
const action = byId('interact');
const actionLabel = byId('action-label');
const exhibitDialog = byId('exhibit');
const moveKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const spawn = { x: 0, z: 0, yaw: 0, pitch: .18 };
const eye = { ...spawn };
const keys = new Set();
const touchKeys = new Map();
const opening = new Set();
const doorStates = new Map();
let doorVersion = 0;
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
  opening.clear();
  doorStates.clear();
  doorVersion++;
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
  const running = pressed('ShiftLeft') || pressed('ShiftRight');
  const stride = frameTime * (running ? 8.3 : 4.6) / Math.hypot(forward, strafe);
  const sx = Math.sin(eye.yaw), cz = Math.cos(eye.yaw);
  const x = eye.x + stride*(sx*forward + cz*strafe);
  const z = eye.z + stride*(cz*forward - sx*strafe);
  if (passable(x, eye.z, walls, doorStates)) eye.x = x;
  if (passable(eye.x, z, walls, doorStates)) eye.z = z;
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

function galleryPortalPrompt({ gallery, portal }, inside) {
  const exit = portal.role === 'exit';
  const label = gallery.name + (exit ? ' · 后出口' : ' · 前入口');
  if (!gallery.open) {
    prompt(label + ' · Coming soon');
    return;
  }
  if ((doorStates.get(portal.id) ?? 0) >= doorClearance) {
    prompt(label + '已打开。');
  } else if (opening.has(portal.id)) {
    prompt(label + '正在打开。');
  } else if (exit === inside) {
    prompt(label, exit ? '打开出口门' : '打开入口门', () => opening.add(portal.id));
  } else {
    prompt(exit ? '这是后出口。请从大厅前方的 ' + gallery.name + ' 入口进入。' : '这是前入口。后出口在展厅另一端。');
  }
}

function updateHud(modelErrors) {
  if (eye.z < entrance.z) {
    place.textContent = '博物馆正门';
    const bay = entrance.z-eye.z < 3.35 &&
      entrance.bays.find(({ x }) => Math.abs(x-eye.x) < entrance.halfDoor+.45);
    if (bay?.id === 'entrance') {
      if (!doorStates.has(bay.id) && !opening.has(bay.id)) {
        prompt('Pintu Utama · 入口', '打开大门', () => opening.add(bay.id));
      } else {
        prompt((doorStates.get(bay.id) ?? 0) < doorClearance ? '入口正在打开。' : '入口已打开，向前进入大厅。');
      }
    } else if (bay?.id === 'tickets') {
      prompt('Kaunter Tiket · 售票处');
    } else if (bay?.id === 'closed') {
      prompt('Ditutup · 此门关闭');
    } else {
      prompt('上台阶后向左走，左侧是可进入的正门。');
    }
    return;
  }
  const currentGallery = galleryAt(eye.x, eye.z);
  const doorway = nearbyPortal(eye.x, eye.z);
  if (currentGallery) {
    place.textContent = currentGallery.name + ' · ' + currentGallery.title;
    if (doorway?.gallery === currentGallery) {
      galleryPortalPrompt(doorway, true);
      return;
    }
    const nearby = currentGallery.exhibits.find(exhibit => Math.hypot(exhibit.x-eye.x, exhibit.z-eye.z) < 2.25);
    if (nearby) {
      prompt(nearby.title + ' · ' + nearby.subtitle, '阅读展签', () => readExhibit(nearby));
    } else {
      const hasModelError = currentGallery.exhibits.some(exhibit => modelErrors.has(exhibit.id));
      prompt(hasModelError ? '部分展品模型加载失败，仍可走近阅读展签。' : '走近展台按 E 阅读展签，沿展厅后方出口返回大厅。');
    }
    return;
  }
  place.textContent = 'Muzium Negara · 一楼大厅';
  if (doorway) {
    galleryPortalPrompt(doorway, false);
  } else if (eye.z > stairBarrierZ - 4.4) {
    prompt('二楼 · Gallery C、Gallery D · Coming soon');
  } else if (openGallery) {
    const side = openGallery.side < 0 ? '左' : '右';
    prompt(openGallery.name + ' 已开放，前入口在大厅' + side + '侧。');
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
    renderer.begin({ ...eye, y: groundHeight(eye.z)*buildingHeightScale+1.68 });
    renderer.draw(level.base);
    for (const surface of level.surfaces) renderer.draw(surface.shape, undefined, 0, 1, surface.texture, surface.material);
    for (const door of level.doors) drawDoor(renderer, door, doorStates.get(door.id) ?? 0);
    if (eye.z > entrance.z) {
      for (const exhibit of exhibits) {
        const model = models.get(exhibit.id);
        if (!model) continue;
        const y = exhibit.height*buildingHeightScale - model.bottom*exhibit.size;
        renderer.draw(model.shape, [exhibit.x,y,exhibit.z], exhibit.rotation, exhibit.size, model.texture, material.artifact);
      }
    }
  }
  const drawn = { ...eye, doorVersion: -1, density: 0 };
  function frame(now) {
    const elapsed = Math.min(.15, (now-lastFrame)/1000);
    lastFrame = now;
    for (const id of opening) {
      const progress = Math.min(1, (doorStates.get(id) ?? 0) + elapsed*1.04);
      doorStates.set(id, progress);
      if (progress === 1) opening.delete(id);
      doorVersion++;
    }
    if (!exhibitDialog.open && (keys.size || touchKeys.size)) {
      const steps = Math.ceil(elapsed/.032);
      for (let step = 0; step < steps; step++) controls(elapsed/steps, level.walls);
    }
    updateHud(modelErrors);
    if (redraw || drawn.x !== eye.x || drawn.z !== eye.z || drawn.yaw !== eye.yaw ||
      drawn.pitch !== eye.pitch || drawn.doorVersion !== doorVersion || drawn.density !== devicePixelRatio) {
      draw();
      Object.assign(drawn, eye, { doorVersion, density: devicePixelRatio });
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
