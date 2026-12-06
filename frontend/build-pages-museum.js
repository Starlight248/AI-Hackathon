import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { museumFiles, museumModels } from './museum-files.js';
import { prepareExhibit } from './src/exhibit-mesh.js';

const pages = new URL('../heritageverse-source/HeritageVerse/frontend/dist/pages/', import.meta.url);
const destination = new URL('museum/', pages);
await Promise.all(['src/', 'exhibits/'].map(path => mkdir(new URL(path, destination), { recursive: true })));
await Promise.all(museumFiles.map(async path => {
  const input = new URL(path, import.meta.url);
  const output = new URL(path, destination);
  if (path === 'index.html') {
    const html = await readFile(input, 'utf8');
    await writeFile(output, html.replace('<html lang="en">', '<html lang="en" data-hosting="static">'));
    return;
  }
  await copyFile(input, output);
}));

await copyFile(new URL('../muzium_knowledge%20base', import.meta.url), new URL('knowledge.json', destination));
for (const [id, file] of museumModels) {
  const model = await prepareExhibit(await readFile(file));
  await writeFile(new URL('exhibits/' + id, destination), model);
  console.log(`Packaged ${id} (${(model.length / 1024 / 1024).toFixed(1)} MiB)`);
}
