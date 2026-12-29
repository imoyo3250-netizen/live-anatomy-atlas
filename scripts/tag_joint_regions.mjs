/**
 * Finds the parts of each body that reach the shoulder, elbow, hip and ankle, for the regions of those names.
 *
 *     node scripts/tag_joint_regions.mjs
 *
 * A part belongs to a joint when it is part of that limb and its surface enters the box around the joint in
 * src/data/jointBoxes.json. Run it again after changing the models, the boxes or the limb regions.
 */
import fs from 'node:fs';
import draco3d from 'draco3d';

const boxes = JSON.parse(fs.readFileSync('src/data/jointBoxes.json', 'utf8'));
const LIMB = { shoulder: ['upper-limb', 'right-upper-limb'], elbow: ['upper-limb', 'right-upper-limb'], hip: ['lower-limbs'], ankle: ['lower-limbs'] };
const BODIES = {
  male: ['public/models', 'src/data/generated/body-manifest.json'],
  female: ['public/models-female', 'src/data/generated/female-manifest.json'],
};
const decoderModule = await draco3d.createDecoderModule({});

function* readTriangles(gltf, bin, primitive) {
  const { bufferView } = primitive.extensions.KHR_draco_mesh_compression;
  const { byteOffset = 0, byteLength } = gltf.bufferViews[bufferView];
  const decoder = new decoderModule.Decoder();
  const buffer = new decoderModule.DecoderBuffer();
  buffer.Init(new Int8Array(bin.subarray(byteOffset, byteOffset + byteLength)), byteLength);
  const mesh = new decoderModule.Mesh();
  const status = decoder.DecodeBufferToMesh(buffer, mesh);
  if (!status.ok()) throw new Error(status.error_msg());
  const attribute = decoder.GetAttributeByUniqueId(mesh, primitive.extensions.KHR_draco_mesh_compression.attributes.POSITION);
  const values = new decoderModule.DracoFloat32Array();
  decoder.GetAttributeFloatForAllPoints(mesh, attribute, values);
  const face = new decoderModule.DracoInt32Array();
  const point = (i) => [values.GetValue(i * 3), values.GetValue(i * 3 + 1), values.GetValue(i * 3 + 2)];
  try {
    for (let f = 0; f < mesh.num_faces(); f++) {
      decoder.GetFaceFromMesh(mesh, f, face);
      yield [0, 1, 2].map((i) => point(face.GetValue(i)));
    }
  } finally {
    for (const used of [face, values, mesh, buffer, decoder]) decoderModule.destroy(used);
  }
}

/** Moves a point by its node's own place, turn and size. The models have no nested nodes that move. */
function place({ translation: t = [0, 0, 0], rotation: [x, y, z, w] = [0, 0, 0, 1], scale: s = [1, 1, 1] }, point) {
  const p = point.map((v, i) => v * s[i]);
  const c = [y * p[2] - z * p[1] + w * p[0], z * p[0] - x * p[2] + w * p[1], x * p[1] - y * p[0] + w * p[2]];
  return [p[0] + 2 * (y * c[2] - z * c[1]) + t[0], p[1] + 2 * (z * c[0] - x * c[2]) + t[1], p[2] + 2 * (x * c[1] - y * c[0]) + t[2]];
}

const out = {};
for (const [body, [folder, manifestPath]] of Object.entries(BODIES)) {
  const parts = new Map(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).structures.map((s) => [s.originalName, s]));
  const found = Object.fromEntries(Object.keys(LIMB).map((joint) => [joint, new Set()]));
  const seen = new Set();
  for (const tier of ['upper-limb-left', 'body-rest']) {
    for (const file of fs.readdirSync(`${folder}/${tier}`).filter((f) => f.endsWith('.glb') && !f.startsWith('attachments'))) {
      const glb = fs.readFileSync(`${folder}/${tier}/${file}`);
      const jsonLength = glb.readUInt32LE(12);
      const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength).toString('utf8'));
      const bin = glb.subarray(28 + jsonLength);
      for (const node of gltf.nodes) {
        const part = parts.get(node.extras?.originalName ?? node.name);
        if (node.mesh === undefined || !part) continue;
        if (node.matrix) throw new Error(`${node.name} is placed by a matrix`);
        seen.add(part.originalName);
        // The right side is given the same parts as the left, as in the hand, knee and foot
        if (part.side === 'right') continue;
        const joints = Object.keys(LIMB).filter((joint) => part.regions?.some((r) => LIMB[joint].includes(r)));
        if (joints.length === 0) continue;
        for (const primitive of gltf.meshes[node.mesh].primitives) {
          for (const triangle of readTriangles(gltf, bin, primitive)) {
            const corners = triangle.map((p) => place(node, p));
            for (const joint of joints) {
              const { left } = boxes[joint][body];
              // Long shafts have long triangles, so corners alone can miss the box: test the middles of the sides too
              const middles = corners.map((c, i) => c.map((v, a) => (v + corners[(i + 1) % 3][a]) / 2));
              if ([...corners, ...middles].some((p) => p.every((v, a) => v >= left[0][a] && v <= left[1][a]))) found[joint].add(part.baseName);
            }
          }
        }
      }
    }
  }
  const missing = [...parts.keys()].filter((name) => !seen.has(name));
  if (missing.length > 0) console.warn(`${body}: ${missing.length} parts of the manifest are in no model, such as ${missing.slice(0, 3).join(', ')}`);
  out[body] = Object.fromEntries(Object.entries(found).map(([joint, bases]) => [joint, [...bases].sort()]));
  for (const [joint, bases] of Object.entries(found)) console.log(`${body} ${joint}: ${bases.size} parts`);
}
fs.writeFileSync('src/data/generated/joint-regions.json', JSON.stringify(out));
