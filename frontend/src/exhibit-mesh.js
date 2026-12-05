// Flatten the single-mesh collection exports into a lightweight runtime mesh.
// Group nearby vertices in both position and UV space to keep texture seams.
export function prepareExhibit(file) {
  if (file.readUInt32LE(0) !== 0x46546c67 || file.readUInt32LE(4) !== 2) {
    throw new Error('Expected a GLB 2 collection model');
  }
  const jsonLength = file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + jsonLength));
  const binaryStart = 28 + jsonLength;
  const primitive = gltf.meshes[0].primitives[0];
  const read = (index, Type, channels) => {
    const accessor = gltf.accessors[index];
    const view = gltf.bufferViews[accessor.bufferView];
    return new Type(file.buffer, file.byteOffset + binaryStart + (view.byteOffset || 0) +
      (accessor.byteOffset || 0), accessor.count * channels);
  };
  const position = read(primitive.attributes.POSITION, Float32Array, 3);
  const uv = read(primitive.attributes.TEXCOORD_0, Float32Array, 2);
  const indices = read(primitive.indices, Uint32Array, 1);
  const { min, max } = gltf.accessors[primitive.attributes.POSITION];
  const middle = min.map((value, axis) => (value + max[axis]) / 2);
  const size = Math.max(...max.map((value, axis) => value - min[axis]));
  const grid = 82;
  const uvGrid = 144;
  const vertexMap = new Uint32Array(position.length / 3);
  const positions = new Map();
  const clusters = new Map();
  const vertices = new Float32Array(vertexMap.length * 5);
  const cell = value => Math.floor((value + 0.501) * grid);
  let vertexCount = 0;
  for (let index = 0; index < vertexMap.length; index++) {
    const x = (position[index * 3] - middle[0]) / size;
    const y = (position[index * 3 + 1] - middle[1]) / size;
    const z = (position[index * 3 + 2] - middle[2]) / size;
    const u = uv[index * 2], v = uv[index * 2 + 1];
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
  const material = gltf.materials[primitive.material].pbrMetallicRoughness;
  const image = gltf.images[gltf.textures[material.baseColorTexture.index].source];
  const view = gltf.bufferViews[image.bufferView];
  const textureStart = binaryStart + view.byteOffset;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(vertexCount, 0);
  header.writeUInt32LE(count, 4);
  header.writeFloatLE((min[1] - middle[1]) / size, 8);
  return Buffer.concat([
    header,
    Buffer.from(vertices.buffer, 0, vertexCount * 20),
    Buffer.from(triangles.buffer, 0, count * 4),
    file.subarray(textureStart, textureStart + view.byteLength),
  ]);
}
