import { createRenderer, fetchExhibit } from './gl.js';
import { doorClearance, drawDoor } from './doors.js';
import { buildingHeightScale, entrance, exhibits, galleryAt, groundHeight, lobbyGuide, nearbyPortal, openGallery, stairBarrierZ } from './layout.js';
import { createLevel, passable } from './level.js';
import { material } from './materials.js';
import { createCoordinateDisplay } from './coordinates.js';
import { createExhibitPreview } from './exhibit-preview.js';
import { createBirdFollower } from './bird-follower.js';
import { appendSourceLinks, attachBirdChat } from './bird-chat.js';
import { hangTuahSections } from './hang-tuah.js';
import { exhibitActivities } from './gallery-exhibits.js';

const byId = id => document.getElementById(id);
const canvas = byId('scene');
const message = byId('message');
const place = byId('location');
const action = byId('interact');
const actionLabel = byId('action-label');
const exhibitDialog = byId('exhibit');
const activityLink = byId('exhibit-activity');
const previewPanel = byId('exhibit-preview');
const showArtifactPreview = createExhibitPreview(byId('exhibit-canvas'), byId('exhibit-flip'), byId('exhibit-preview-status'));
const moveKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const startsInLobby = window.location.pathname === '/lobby';
const spawn = startsInLobby ? { x: entrance.bays[0].x, z: entrance.z + 2.1, yaw: .2, pitch: -.04 } : { x: 0, z: 0, yaw: 0, pitch: .18 };
const eye = { ...spawn };
const follower = createBirdFollower(lobbyGuide);
const keys = new Set();
const touchKeys = new Map();
const opening = new Set();
const doorStates = new Map();
let doorVersion = 0;
let activeAction;
let lastPrompt = '';
let lastFrame = performance.now();
let drag;
let guideJoined = startsInLobby;
let currentExhibit;
const chat = attachBirdChat({
  panel: byId('bird-chat'), toggle: byId('bird-chat-toggle'), close: byId('bird-chat-close'),
  log: byId('bird-chat-log'), form: byId('bird-chat-form'), input: byId('bird-chat-input'), send: byId('bird-chat-send'),
  getExhibit: () => currentExhibit,
  onFocus: () => { keys.clear(); touchKeys.clear(); },
});

function rotate(dx, dy) {
  eye.yaw = (eye.yaw + dx) % (Math.PI * 2);
  eye.pitch = Math.max(-1.12, Math.min(1.12, eye.pitch + dy));
}

function reset() {
  Object.assign(eye, spawn);
  follower.reset();
  guideJoined = startsInLobby;
  currentExhibit = undefined;
  opening.clear();
  doorStates.clear();
  doorVersion++;
  keys.clear();
  touchKeys.clear();
  canvas.focus({ preventScroll: true });
}

function openLabel(title, subtitle, text, withPreview = false) {
  keys.clear();
  touchKeys.clear();
  byId('exhibit-subtitle').textContent = subtitle;
  byId('exhibit-title').textContent = title;
  byId('exhibit-text').textContent = text;
  byId('exhibit-story').replaceChildren();
  activityLink.hidden = true;
  activityLink.removeAttribute('href');
  previewPanel.hidden = !withPreview;
  exhibitDialog.classList.toggle('has-preview', withPreview);
  exhibitDialog.showModal();
  if (withPreview) void showArtifactPreview();
}

function readExhibit(exhibit) {
  const isHangTuah = exhibit.id === 'hang-tuah';
  openLabel(exhibit.title, openGallery.name, isHangTuah ? '' : exhibit.text ?? 'Coming soon', isHangTuah);
  const activity = exhibitActivities[exhibit.pedestal];
  if (activity) {
    activityLink.href = new URL('../../HeritageVerse-3-Exhibits/' + activity.page, import.meta.url).href;
    activityLink.setAttribute('aria-label', `Activity: ${activity.title} (opens in a new tab)`);
    activityLink.hidden = false;
  }
  if (!isHangTuah) return;
  const story = byId('exhibit-story');
  for (const { title, text, sources } of hangTuahSections) {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    const paragraph = document.createElement('p');
    heading.textContent = title;
    paragraph.textContent = text;
    section.append(heading, paragraph);
    appendSourceLinks(section, sources);
    story.append(section);
  }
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
  if (eye.z >= entrance.z) guideJoined = true;
  if (guideJoined) follower.track(eye);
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
  const label = gallery.name + (exit ? ' · Rear Exit' : ' · Front Entrance');
  if (!gallery.open) {
    prompt(label + ' · Coming soon');
    return;
  }
  if ((doorStates.get(portal.id) ?? 0) >= doorClearance) {
    prompt(label + ' · Open');
  } else if (opening.has(portal.id)) {
    prompt(label + ' · Opening');
  } else if (exit === inside) {
    prompt(label, exit ? 'Open Exit Door' : 'Open Entrance Door', () => opening.add(portal.id));
  } else {
    prompt(exit ? `Use the ${gallery.name} entrance near the front of the lobby.` : 'The exit is at the far end of the gallery.');
  }
}

function updateHud(modelErrors) {
  currentExhibit = undefined;
  if (eye.z < entrance.z) {
    place.textContent = 'Museum Entrance';
    const bay = entrance.z-eye.z < 3.35 &&
      entrance.bays.find(({ x }) => Math.abs(x-eye.x) < entrance.halfDoor+.45);
    if (bay?.id === 'entrance') {
      if (!doorStates.has(bay.id) && !opening.has(bay.id)) {
        prompt(bay.title, 'Open Main Door', () => opening.add(bay.id));
      } else {
        prompt((doorStates.get(bay.id) ?? 0) < doorClearance ? 'The main door is opening.' : 'The main door is open. Walk into the lobby.');
      }
    } else if (bay) {
      prompt(bay.title);
    } else {
      prompt('Go up the steps and turn left to reach the main entrance.');
    }
    return;
  }
  const currentGallery = galleryAt(eye.x, eye.z);
  const doorway = nearbyPortal(eye.x, eye.z);
  if (currentGallery) {
    place.textContent = currentGallery.name;
    if (doorway?.gallery === currentGallery) {
      galleryPortalPrompt(doorway, true);
      return;
    }
    let nearby;
    let closest = 2.25;
    for (const exhibit of currentGallery.exhibits) {
      const width = exhibit.floorFootprint?.[0] ?? 0;
      const depth = exhibit.floorFootprint?.[1] ?? 0;
      const dx = Math.max(0, Math.abs(exhibit.x - eye.x) - width / 2);
      const dz = Math.max(0, Math.abs(exhibit.z - eye.z) - depth / 2);
      const distance = Math.hypot(dx, dz);
      if (distance >= closest) continue;
      nearby = exhibit;
      closest = distance;
    }
    if (nearby) {
      currentExhibit = nearby.id;
      prompt(nearby.title, nearby.id === 'hang-tuah' ? 'Inspect Artifact' : 'Read Exhibit Label', () => readExhibit(nearby));
    } else {
      const hasModelError = currentGallery.exhibits.some(exhibit => modelErrors.has(exhibit.id));
      prompt(hasModelError ? 'Some models could not load. Their exhibit labels are still available.' : 'Approach an exhibit to read its label. Use the rear exit to return to the lobby.');
    }
    return;
  }
  place.textContent = 'National Museum · Level 1 Lobby';
  if (doorway) {
    galleryPortalPrompt(doorway, false);
  } else if (Math.hypot(eye.x - follower.bird.x, eye.z - follower.bird.z) < lobbyGuide.reach) {
    prompt('Bird Guide', 'Talk to the Guide', () => chat.open());
  } else if (eye.z > stairBarrierZ - 4.4) {
    prompt('Level 2 · Galleries C and D · Coming soon');
  } else if (openGallery) {
    const side = openGallery.side < 0 ? 'left' : 'right';
    prompt(`${openGallery.name} is open. Its entrance is on the ${side} side of the lobby.`);
  } else {
    prompt('The galleries are currently closed.');
  }
}

function attachControls() {
  activityLink.addEventListener('click', () => {
    try {
      if (!localStorage.getItem('heritageverse-language')) localStorage.setItem('heritageverse-language', 'en');
    } catch {
      // The standalone activity can still open when browser storage is unavailable.
    }
  });
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || exhibitDialog.open || event.target.closest?.('#bird-chat, #bird-chat-toggle')) return;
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
  let bird;
  let birdAnimationStart;
  let birdPose;
  let redraw = true;
  new ResizeObserver(() => { redraw = true; }).observe(canvas);
  fetchExhibit('bird-guide', renderer).then(model => {
    bird = model;
    redraw = true;
  }).catch(error => console.error(error));
  // Limit concurrent processing of the original high-resolution scans.
  async function loadExhibits() {
    for (const exhibit of exhibits) {
      try {
        models.set(exhibit.id, await fetchExhibit(exhibit.id, renderer));
        redraw = true;
      } catch (error) {
        console.error(error);
        modelErrors.add(exhibit.id);
      }
    }
  }
  void loadExhibits();
  attachControls();
  if (startsInLobby && !window.matchMedia('(max-width: 660px)').matches) chat.open(false);
  const showCoordinates = createCoordinateDisplay(byId('location-badge'));
  function draw() {
    renderer.begin({ ...eye, y: groundHeight(eye.z)*buildingHeightScale+1.68 });
    renderer.draw(level.base);
    for (const surface of level.surfaces) renderer.draw(surface.shape, undefined, 0, 1, surface.texture, surface.material);
    for (const door of level.doors) drawDoor(renderer, door, doorStates.get(door.id) ?? 0);
    if (bird) {
      const { x, z, yaw } = follower.bird;
      const y = groundHeight(z) * buildingHeightScale + .9 - bird.bottom * lobbyGuide.size;
      for (const { shape, texture } of bird.opaque) {
        renderer.draw(shape, [x, y, z], yaw, lobbyGuide.size, texture, material.artifact, 1, birdPose);
      }
    }
    if (eye.z > entrance.z) {
      const glass = [];
      for (const exhibit of exhibits) {
        const model = models.get(exhibit.id);
        if (!model) continue;
        const y = exhibit.height*buildingHeightScale - model.bottom*exhibit.size;
        const position = [exhibit.x, y, exhibit.z];
        for (const part of model.opaque) {
          renderer.draw(part.shape, position, exhibit.rotation, exhibit.size, part.texture, material.artifact);
        }
        for (const part of model.transparent) glass.push({ part, position, exhibit });
      }
      for (const { part, position, exhibit } of glass) {
        renderer.draw(part.shape, position, exhibit.rotation, exhibit.size, part.texture, material.artifact, part.alpha);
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
    if (!exhibitDialog.open && follower.advance(elapsed, (x, z) => passable(x, z, level.walls, doorStates))) redraw = true;
    if (bird?.animation) {
      const { duration, frames } = bird.animation;
      const nearBird = Math.hypot(eye.x - follower.bird.x, eye.z - follower.bird.z) < 13;
      if (!nearBird) birdAnimationStart = undefined;
      else if (!exhibitDialog.open) {
        birdAnimationStart ??= now;
        const time = (now - birdAnimationStart) % duration;
        const pose = frames[Math.floor(time / duration * (frames.length - 1))];
        if (pose !== birdPose) {
          birdPose = pose;
          redraw = true;
        }
      }
    }
    updateHud(modelErrors);
    showCoordinates?.(eye.x, groundHeight(eye.z) * buildingHeightScale, eye.z);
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
