import { Matrix4, Quaternion, Vector3 } from '../../Bird/vendor/three/three.core.js';

export function prepareBirdAnimation(gltf, read, middle, size) {
  const clip = gltf.animations?.find(animation => animation.name === 'Head Shake Loop');
  if (!clip) return;

  const skin = gltf.skins[0];
  if (skin.joints.length !== 2) throw new Error('Bird animation requires its two-joint rig');
  const parents = new Map(gltf.nodes.flatMap((node, index) => (node.children ?? []).map(child => [child, index])));
  const tracks = clip.channels.map(({ target, sampler }) => {
    const { input, output, interpolation } = clip.samplers[sampler];
    return { ...target, interpolation, times: read(input, Float32Array, 1),
      values: read(output, Float32Array, target.path === 'rotation' ? 4 : 3) };
  });
  const inverseBind = read(skin.inverseBindMatrices, Float32Array, 16);
  const toAsset = new Matrix4().makeScale(size, size, size).setPosition(...middle);
  const toRuntime = toAsset.clone().invert();
  const duration = Math.max(...tracks.map(track => track.times.at(-1)));
  const frameCount = Math.round(duration * 30) + 1;
  const matrices = new Float32Array(frameCount * 32);

  for (let frame = 0; frame < frameCount; frame++) {
    const time = frame * duration / (frameCount - 1);
    const poses = gltf.nodes.map(node => ({
      translation: new Vector3().fromArray(node.translation ?? [0, 0, 0]),
      rotation: new Quaternion().fromArray(node.rotation ?? [0, 0, 0, 1]),
      scale: new Vector3().fromArray(node.scale ?? [1, 1, 1]),
    }));
    for (const track of tracks) sampleTrack(poses[track.node][track.path], track, time);
    const local = poses.map(({ translation, rotation, scale }) => new Matrix4().compose(translation, rotation, scale));
    function world(index) {
      return parents.has(index) ? world(parents.get(index)).multiply(local[index]) : local[index].clone();
    }
    skin.joints.forEach((joint, index) => {
      const transform = world(joint).multiply(new Matrix4().fromArray(inverseBind, index * 16));
      // The wire mesh is centered and scaled after decoding, so express the joint in the same space.
      transform.premultiply(toRuntime).multiply(toAsset).toArray(matrices, frame * 32 + index * 16);
    });
  }

  return { frameCount, duration, matrices };
}

function sampleTrack(pose, { times, values, interpolation, path }, time) {
  const next = times.findIndex(key => key > time);
  const previous = next === -1 ? times.length - 1 : Math.max(0, next - 1);
  const quaternion = path === 'rotation';
  const channels = quaternion ? 4 : 3;
  pose.fromArray(values, previous * channels);
  if (interpolation !== 'LINEAR' || next <= previous) return;
  const blend = (time - times[previous]) / (times[next] - times[previous]);
  if (quaternion) pose.slerp(new Quaternion().fromArray(values, next * channels), blend);
  else pose.lerp(new Vector3().fromArray(values, next * channels), blend);
}
