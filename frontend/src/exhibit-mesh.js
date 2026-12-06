export async function prepareExhibit(file) {
  if (file.readUInt32LE(0) !== 0x46546c67 || file.readUInt32LE(4) !== 2) {
    throw new Error('Expected a GLB 2 collection model');
  }
  const jsonLength = file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + jsonLength));
  const binaryStart = 28 + jsonLength;
  const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
  const bounds = primitives.map(primitive => gltf.accessors[primitive.attributes.POSITION]);
  const min = [0, 1, 2].map(axis => Math.min(...bounds.map(bound => bound.min[axis])));
  const max = [0, 1, 2].map(axis => Math.max(...bounds.map(bound => bound.max[axis])));
  const middle = min.map((value, axis) => (value + max[axis]) / 2);
  const size = Math.max(...max.map((value, axis) => value - min[axis]));
  const read = (index, Type, channels) => {
    const accessor = gltf.accessors[index];
    const view = gltf.bufferViews[accessor.bufferView];
    return new Type(file.buffer, file.byteOffset + binaryStart + (view.byteOffset || 0) +
      (accessor.byteOffset || 0), accessor.count * channels);
  };
  let animation;
  if (gltf.animations?.some(clip => clip.name === 'Head Shake Loop')) {
    const { prepareBirdAnimation } = await import('./bird-animation.js');
    animation = prepareBirdAnimation(gltf, read, middle, size);
  }
  const header = Buffer.alloc(8);
  // The high bit denotes six floats per vertex and an animation trailer after the meshes.
  header.writeUInt32LE(primitives.length + (animation ? 0x80000000 : 0), 0);
  header.writeFloatLE((min[1] - middle[1]) / size, 4);
  function bufferView(index) {
    const view = gltf.bufferViews[index];
    const start = binaryStart + (view.byteOffset ?? 0);
    return file.subarray(start, start + view.byteLength);
  }
  const parts = await Promise.all(primitives.map(async primitive => {
    const compression = primitive.extensions?.KHR_draco_mesh_compression;
    let geometry;
    if (compression) {
      const { decodeDracoMesh } = await import('./draco-mesh.js');
      geometry = await decodeDracoMesh(bufferView(compression.bufferView), compression.attributes);
    } else {
      const { POSITION, TEXCOORD_0 } = primitive.attributes;
      geometry = {
        position: read(POSITION, Float32Array, 3),
        uv: TEXCOORD_0 === undefined ? undefined : read(TEXCOORD_0, Float32Array, 2),
        indices: read(primitive.indices, Uint32Array, 1),
      };
    }
    const { position, uv, indices, joints, weights } = geometry;
    const stride = animation ? 6 : 5;
    const { vertices, triangles } = animation ? skinnedGeometry(position, uv, indices, middle, size, joints, weights) :
      prepareGeometry(position, uv, indices, middle, size);
    const { pbrMetallicRoughness: material, alphaMode } = gltf.materials[primitive.material];
    const [red, green, blue, alpha] = material.baseColorFactor ?? [1, 1, 1, 1];
    const color = [red, green, blue, alphaMode === 'BLEND' ? alpha : 1];
    let texture = Buffer.alloc(0);
    if (material.baseColorTexture) {
      const image = gltf.images[gltf.textures[material.baseColorTexture.index].source];
      texture = bufferView(image.bufferView);
    }
    const partHeader = Buffer.alloc(16);
    partHeader.writeUInt32LE(vertices.length / stride, 0);
    partHeader.writeUInt32LE(triangles.length, 4);
    partHeader.writeUInt32LE(texture.length, 8);
    color.forEach((channel, index) => { partHeader[12 + index] = Math.round(channel * 255); });
    const padding = Buffer.alloc((4 - texture.length % 4) % 4);
    return [partHeader, bytes(vertices), bytes(triangles), texture, padding];
  }));
  const chunks = [header, ...parts.flat()];
  if (animation) {
    const trailer = Buffer.alloc(8);
    trailer.writeUInt32LE(animation.frameCount, 0);
    trailer.writeFloatLE(animation.duration, 4);
    chunks.push(trailer, bytes(animation.matrices));
  }
  return Buffer.concat(chunks);
}

function bytes(array) {
  return Buffer.from(array.buffer, array.byteOffset, array.byteLength);
}

function skinnedGeometry(position, uv, indices, middle, size, joints, weights) {
  if (!joints || !weights) throw new Error('Animated bird is missing vertex weights');
  const count = position.length / 3;
  const vertices = new Float32Array(count * 6);
  for (let index = 0; index < count; index++) {
    const offset = index * 6;
    for (let axis = 0; axis < 3; axis++) vertices[offset + axis] = (position[index * 3 + axis] - middle[axis]) / size;
    vertices[offset + 3] = uv[index * 2];
    vertices[offset + 4] = uv[index * 2 + 1];
    let headWeight = 0, totalWeight = 0;
    for (let influence = index * 4; influence < index * 4 + 4; influence++) {
      totalWeight += weights[influence];
      if (joints[influence] === 1) headWeight += weights[influence];
    }
    vertices[offset + 5] = totalWeight ? headWeight / totalWeight : 0;
  }
  return { vertices, triangles: indices };
}

function prepareGeometry(position, uv, indices, middle, size) {
  const vertexTotal = position.length / 3;
  const vertices = new Float32Array(vertexTotal * 5);
  if (vertexTotal < 10_000) {
    for (let index = 0; index < vertexTotal; index++) {
      const offset = index * 5;
      for (let axis = 0; axis < 3; axis++) vertices[offset + axis] = (position[index * 3 + axis] - middle[axis]) / size;
      vertices[offset + 3] = uv?.[index * 2] ?? 0;
      vertices[offset + 4] = uv?.[index * 2 + 1] ?? 0;
    }
    return { vertices, triangles: indices };
  }

  // Keep texture seams while grouping nearby vertices on dense scans.
  const grid = 82;
  const uvGrid = 144;
  const vertexMap = new Uint32Array(vertexTotal);
  const positions = new Map();
  const clusters = new Map();
  const cell = value => Math.floor((value + 0.501) * grid);
  let vertexCount = 0;
  for (let index = 0; index < vertexMap.length; index++) {
    const x = (position[index * 3] - middle[0]) / size;
    const y = (position[index * 3 + 1] - middle[1]) / size;
    const z = (position[index * 3 + 2] - middle[2]) / size;
    const u = uv?.[index * 2] ?? 0, v = uv?.[index * 2 + 1] ?? 0;
    const space = (cell(x) * (grid + 1) + cell(y)) * (grid + 1) + cell(z);
    const key = (space * (uvGrid + 2) + Math.floor(u * uvGrid)) * (uvGrid + 2) + Math.floor(v * uvGrid);
    let reduced = clusters.get(key);
    if (reduced === undefined) {
      reduced = vertexCount++;
      clusters.set(key, reduced);
      const offset = reduced * 5;
      // UV seams can keep multiple texture coordinates at a shared position.
      const positionOffset = positions.get(space);
      if (positionOffset === undefined) {
        positions.set(space, offset);
        vertices.set([x, y, z], offset);
      } else {
        vertices.set(vertices.subarray(positionOffset, positionOffset + 3), offset);
      }
      vertices[offset + 3] = u;
      vertices[offset + 4] = v;
    }
    vertexMap[index] = reduced;
  }
  const triangles = new Uint32Array(indices.length);
  let count = 0;
  for (let index = 0; index < indices.length; index += 3) {
    const a = vertexMap[indices[index]], b = vertexMap[indices[index + 1]], c = vertexMap[indices[index + 2]];
    if (a === b || b === c || c === a) continue;
    triangles[count++] = a;
    triangles[count++] = b;
    triangles[count++] = c;
  }
  return { vertices: vertices.subarray(0, vertexCount * 5), triangles: triangles.subarray(0, count) };
}
