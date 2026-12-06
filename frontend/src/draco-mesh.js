import createDecoder from '../../Bird/vendor/three/addons/libs/draco/gltf/draco_decoder.js';

let decoderModule;

export async function decodeDracoMesh(data, attributeIds) {
  decoderModule ??= createDecoder({});
  const draco = await decoderModule;
  const decoder = new draco.Decoder();
  const input = new draco.DecoderBuffer();
  const mesh = new draco.Mesh();
  const attributeData = new draco.DracoFloat32Array();
  const face = new draco.DracoInt32Array();
  try {
    input.Init(new Int8Array(data.buffer, data.byteOffset, data.byteLength), data.length);
    const status = decoder.DecodeBufferToMesh(input, mesh);
    if (!status.ok()) throw new Error(status.error_msg());

    function attribute(semantic) {
      if (attributeIds[semantic] === undefined) return;
      const source = decoder.GetAttributeByUniqueId(mesh, attributeIds[semantic]);
      if (!decoder.GetAttributeFloatForAllPoints(mesh, source, attributeData)) {
        throw new Error('Cannot decode ' + semantic + ' from the Draco mesh');
      }
      return Float32Array.from({ length: attributeData.size() }, (_, i) => attributeData.GetValue(i));
    }

    const indices = new Uint32Array(mesh.num_faces() * 3);
    for (let index = 0; index < indices.length; index += 3) {
      decoder.GetFaceFromMesh(mesh, index / 3, face);
      for (let vertex = 0; vertex < 3; vertex++) indices[index + vertex] = face.GetValue(vertex);
    }
    return {
      position: attribute('POSITION'), uv: attribute('TEXCOORD_0'), indices,
      joints: attribute('JOINTS_0'), weights: attribute('WEIGHTS_0'),
    };
  } finally {
    for (const object of [face, attributeData, mesh, input, decoder]) draco.destroy(object);
  }
}
