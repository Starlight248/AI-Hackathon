import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { prepareExhibit } from './src/exhibit-mesh.js';
import { exhibitActivities, galleryExhibits } from './src/gallery-exhibits.js';
import { answerMuseumGuide } from './museum-guide.js';

const sourceFrontend = new URL('../heritageverse-source/HeritageVerse/frontend/', import.meta.url);
const sourceBuild = new URL('dist/', sourceFrontend);
const homePage = new URL('../index.html', import.meta.url);
const homePhoto = '/heritageverse-source/HeritageVerse/frontend/public/assets/muzium-negara-entrance.webp';

const models = new Map([
  ['/exhibits/wau', new URL('../Asset/Wau.glb', import.meta.url)],
  ['/exhibits/bird-guide', new URL('../Bird/assets/bird.glb', import.meta.url)],
  ...galleryExhibits.map(({ id, filename, assetPath }) => ['/exhibits/' + id, new URL(assetPath ?? '../Asset/' + filename, import.meta.url)]),
]);
const activities = new Map(Object.values(exhibitActivities).flatMap(({ page }) => {
  const file = new URL('../HeritageVerse-3-Exhibits/' + page, import.meta.url);
  return [['/activities/' + page, file], ['/HeritageVerse-3-Exhibits/' + page, file]];
}));
const files = new Set([
  '/index.html', '/styles.css', '/scene-config.json', '/src/museum.js', '/src/layout.js', '/src/level.js', '/src/gl.js',
  '/src/geometry.js', '/src/materials.js', '/src/doors.js', '/src/exterior.js', '/src/lobby.js', '/src/gallery.js', '/src/stairs.js',
  '/src/coordinates.js', '/src/pedestals.js', '/src/gallery-exhibits.js', '/src/exhibit-preview.js',
  '/src/bird-follower.js', '/src/bird-chat.js', '/src/hang-tuah.js',
]);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
};
const prepared = new Map();

function exhibit(path) {
  if (!prepared.has(path)) {
    prepared.set(path, readFile(models.get(path)).then(prepareExhibit).catch(error => {
      prepared.delete(path);
      throw error;
    }));
  }
  return prepared.get(path);
}

const port = Number(process.env.PORT || 4173);
function json(response, status, payload) {
  response.writeHead(status, { 'Content-Type': mime['.json'], 'Cache-Control': 'no-store' }).end(JSON.stringify(payload));
}

async function guide(request, response) {
  if (request.method !== 'POST') {
    response.writeHead(405, { Allow: 'POST' }).end();
    return;
  }
  let input;
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      size += chunk.length;
      if (size > 8192) {
        request.resume();
        json(response, 413, { error: 'The question is too long.' });
        return;
      }
      chunks.push(chunk);
    }
    input = JSON.parse(Buffer.concat(chunks));
  } catch {
    json(response, 400, { error: 'The question could not be read.' });
    return;
  }
  const question = typeof input?.question === 'string' ? input.question.trim() : '';
  if (!question || question.length > 500) {
    json(response, 400, { error: 'Provide a question between 1 and 500 characters.' });
    return;
  }
  json(response, 200, await answerMuseumGuide({
    question, exhibitId: typeof input.exhibitId === 'string' ? input.exhibitId : undefined,
    previousTopic: typeof input.previousTopic === 'string' ? input.previousTopic : undefined,
  }));
}

async function sourceFile(path) {
  if (path === '/') {
    try {
      return await readFile(new URL('index.html', sourceBuild));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return readFile(homePage);
    }
  }
  try {
    return await readFile(new URL(path.slice(1), sourceBuild));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return readFile(new URL('public' + path, sourceFrontend));
  }
}

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/api/guide') {
    try {
      await guide(request, response);
    } catch (error) {
      console.error(error);
      json(response, 500, { error: 'The Bird Guide is temporarily unavailable.' });
    }
    return;
  }
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const source = pathname === '/' || pathname === homePhoto || /^\/assets\/[\w.-]+$/.test(pathname);
  const home = pathname === '/index.html';
  const path = ['/lobby', '/museum'].includes(pathname) ? '/index.html' : pathname;
  const model = models.has(path);
  const activity = activities.get(path);
  if (!source && !home && !model && !activity && !files.has(path)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const data = source ? await sourceFile(path === homePhoto ? '/assets/muzium-negara-entrance.webp' : path) :
      model ? await exhibit(path) : await readFile(home ? homePage : activity ?? new URL('.' + path, import.meta.url));
    response.writeHead(200, {
      'Content-Type': model ? 'application/octet-stream' : mime[path === '/' ? '.html' : extname(path)] ?? 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
    }).end(request.method === 'HEAD' ? undefined : data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      response.writeHead(404).end();
      return;
    }
    console.error(error);
    response.writeHead(500).end();
  }
});

server.listen(port, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  console.log('HeritageVerse ' + url);
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], {
      stdio: 'ignore',
      windowsHide: true,
    });
    browser.on('error', () => console.error('Open this address in your browser: ' + url));
    browser.unref();
  }
});
