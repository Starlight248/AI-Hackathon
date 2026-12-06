import { buildingHeightScale as configuredHeightScale } from './layout.js';

const vertexSource = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec3 color;
layout(location=4) in float headWeight;
uniform vec3 eye, right, up, forward;
uniform vec3 offset;
uniform vec4 transform;
uniform vec2 lens;
uniform float buildingHeightScale;
uniform int material;
uniform bool skinned;
uniform mat4 joints[2];
out vec3 point, surfaceNormal, tint;
out vec2 texCoord;
vec3 rotate(vec3 p) {
  return vec3(transform.x*p.x + transform.y*p.z, p.y, -transform.y*p.x + transform.x*p.z);
}
void main() {
  vec3 posedPosition = position;
  if (skinned) {
    vec4 vertex = vec4(position, 1.);
    posedPosition = mix(joints[0] * vertex, joints[1] * vertex, headWeight).xyz;
  }
  point = rotate(posedPosition * transform.z) + offset;
  if (material != 2) point.y *= buildingHeightScale;
  surfaceNormal = rotate(normal);
  tint = color;
  texCoord = uv;
  vec3 relative = point - eye;
  float depth = dot(relative, forward);
  gl_Position = vec4(dot(relative, right)*lens.x, dot(relative, up)*lens.y, depth*1.001 - .12, depth);
}`;

const fragmentSource = `#version 300 es
precision highp float;
precision highp int;
in vec3 point, surfaceNormal, tint;
in vec2 texCoord;
uniform sampler2D colorMap;
uniform int material;
uniform vec3 eye;
uniform float opacity;
out vec4 pixel;
void main() {
  vec3 base = tint;
  if (material >= 1 && material <= 3) {
    vec4 sampleColor = texture(colorMap, texCoord);
    if (sampleColor.a < .5) discard;
    if (material == 1) {
      pixel = vec4(sampleColor.rgb, 1.);
      return;
    }
    base = sampleColor.rgb;
  }
  vec3 normal = material == 2
    ? normalize(cross(dFdx(point), dFdy(point))) : normalize(surfaceNormal);
  float directional = max(dot(normal, normalize(vec3(-.48,.78,-.4))), 0.);
  float light = material == 2 ? .86 + directional*.14 : .68 + directional*.32;
  if (material == 0 && normal.y > .8 && point.y < .12) {
    vec2 paving = point.xz / .9;
    vec2 edge = min(fract(paving), 1. - fract(paving));
    float grout = smoothstep(.006, .025, min(edge.x, edge.y));
    float pattern = fract(sin(dot(floor(paving), vec2(12.9898,78.233))) * 43758.5453);
    base *= .80 + .13*grout + .08*pattern;
  }
  if (material != 2) {
    light += pow(.5 + .5*cos(point.z*.84), 3.)*.075;
  }
  float haze = 1. - exp(-length(point-eye)*.012);
  pixel = vec4(mix(base*light, vec3(.17,.18,.17), haze*.56),opacity);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

export function createRenderer(canvas, background = [.43, .59, .68, 1]) {
  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) throw new Error('WebGL 2 is unavailable');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = compile(gl, type, source);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(...background);
  const uniform = name => gl.getUniformLocation(program, name);
  const [eye, right, up, forward, offset, transform, lens, material, buildingHeightScale, opacity] =
    ['eye', 'right', 'up', 'forward', 'offset', 'transform', 'lens', 'material', 'buildingHeightScale', 'opacity'].map(uniform);
  const skinned = uniform('skinned');
  const joints = uniform('joints[0]');
  gl.uniform1i(uniform('colorMap'), 0);
  gl.uniform1f(buildingHeightScale, configuredHeightScale);

  function buffer(target, data) {
    const handle = gl.createBuffer();
    gl.bindBuffer(target, handle);
    gl.bufferData(target, data, gl.STATIC_DRAW);
  }

  function mesh(vertices, indices, hasSkin = false) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const attributes = indices ? [[0, 3, 0], [2, 2, 3]] : [[0, 3, 0], [1, 3, 3], [2, 2, 6], [3, 3, 8]];
    if (hasSkin) attributes.push([4, 1, 5]);
    const stride = indices ? (hasSkin ? 6 : 5) : 11;
    buffer(gl.ARRAY_BUFFER, vertices);
    for (const [location, size, start] of attributes) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, start * 4);
    }
    if (indices) buffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    return { vao, count: indices?.length ?? vertices.length / stride, indexed: Boolean(indices) };
  }

  function texture(image, repeat = false) {
    const handle = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return handle;
  }

  return {
    mesh, texture,
    begin(camera) {
      const ratio = Math.min(devicePixelRatio, 1.5);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const cy = Math.cos(camera.yaw), sy = Math.sin(camera.yaw);
      const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
      gl.uniform3f(eye, camera.x, camera.y, camera.z);
      gl.uniform3f(right, cy, 0, -sy);
      gl.uniform3f(up, -sy*sp, cp, -cy*sp);
      gl.uniform3f(forward, sy*cp, sp, cy*cp);
      const field = 1.37;
      gl.uniform2f(lens, field * Math.min(1, height / width), field * Math.min(1, width / height));
    },
    draw(shape, position = [0, 0, 0], angle = 0, size = 1, map, type = 0, alpha = 1, pose) {
      gl.uniform3fv(offset, position);
      gl.uniform4f(transform, Math.cos(angle), Math.sin(angle), size, 0);
      gl.uniform1i(material, type);
      gl.uniform1f(opacity, alpha);
      gl.uniform1i(skinned, pose ? 1 : 0);
      if (pose) gl.uniformMatrix4fv(joints, false, pose);
      if (map) gl.bindTexture(gl.TEXTURE_2D, map);
      gl.bindVertexArray(shape.vao);
      if (alpha < 1) {
        gl.enable(gl.BLEND);
        gl.depthMask(false);
      }
      if (shape.indexed) gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_INT, 0);
      else gl.drawArrays(gl.TRIANGLES, 0, shape.count);
      if (alpha < 1) {
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    },
  };
}

export async function fetchExhibit(id, renderer) {
  const response = await fetch(new URL('../exhibits/' + id, import.meta.url));
  if (!response.ok) throw new Error('Model request failed');
  const data = await response.arrayBuffer();
  const header = new DataView(data);
  const flags = header.getUint32(0, true);
  const partCount = flags & 0x7fffffff;
  const hasSkin = (flags & 0x80000000) !== 0;
  const stride = hasSkin ? 6 : 5;
  const bottom = header.getFloat32(4, true);
  const opaque = [], transparent = [];
  let offset = 8;
  for (let part = 0; part < partCount; part++) {
    const vertexCount = header.getUint32(offset, true);
    const indexCount = header.getUint32(offset + 4, true);
    const imageLength = header.getUint32(offset + 8, true);
    const color = new Uint8ClampedArray(data.slice(offset + 12, offset + 16));
    const alpha = color[3] / 255;
    const vertexStart = offset + 16;
    const indexStart = vertexStart + vertexCount * stride * 4;
    const imageStart = indexStart + indexCount * 4;
    const vertices = new Float32Array(data, vertexStart, vertexCount * stride);
    const indices = new Uint32Array(data, indexStart, indexCount);
    offset = imageStart + Math.ceil(imageLength / 4) * 4;
    let texture;
    if (imageLength) {
      const imageBytes = new Uint8Array(data, imageStart, imageLength);
      const type = imageBytes[0] === 0x89 && imageBytes[1] === 0x50 ? 'image/png' : 'image/jpeg';
      const image = await createImageBitmap(new Blob([imageBytes], { type }), {
        resizeWidth: 1536, resizeHeight: 1536, resizeQuality: 'high',
      });
      texture = renderer.texture(image);
      image.close();
    } else {
      color[3] = 255;
      texture = renderer.texture(new ImageData(color, 1, 1));
    }
    const shape = renderer.mesh(vertices, indices, hasSkin);
    (alpha < 1 ? transparent : opaque).push({ shape, texture, alpha });
  }
  let animation;
  if (hasSkin) {
    const frameCount = header.getUint32(offset, true);
    const duration = header.getFloat32(offset + 4, true) * 1000;
    const frames = Array.from({ length: frameCount }, (_, index) => new Float32Array(data, offset + 8 + index * 128, 32));
    animation = { duration, frames };
  }
  return { opaque, transparent, bottom, animation };
}
