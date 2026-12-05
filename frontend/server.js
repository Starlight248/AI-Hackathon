import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { prepareExhibit } from './src/exhibit-mesh.js';

const models = new Map([
  ['/exhibits/wau', new URL('../Asset/Wau.glb', import.meta.url)],
  ['/exhibits/gasing', new URL('../Asset/gasing.glb', import.meta.url)],
]);
const files = new Set([
  '/index.html', '/styles.css', '/scene-config.json', '/src/museum.js', '/src/layout.js', '/src/level.js', '/src/gl.js',
  '/src/geometry.js', '/src/materials.js', '/src/doors.js', '/src/exterior.js', '/src/lobby.js', '/src/gallery.js', '/src/stairs.js',
]);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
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
const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const { pathname } = new URL(request.url, 'http://localhost');
  const path = pathname === '/' ? '/index.html' : pathname;
  if (!models.has(path) && !files.has(path)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const model = models.has(path);
    const data = model ? await exhibit(path) : await readFile(new URL('.' + path, import.meta.url));
    response.writeHead(200, {
      'Content-Type': model ? 'application/octet-stream' : mime[extname(path)],
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
    }).end(request.method === 'HEAD' ? undefined : data);
  } catch (error) {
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
