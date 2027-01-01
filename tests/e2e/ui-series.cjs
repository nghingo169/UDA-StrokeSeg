// Deterministic geometric NIfTI-1 phantom, only for local browser fixtures.
// No clinical data, mask or diagnosis. All sequences share an affine and depth.
const { gzipSync } = require("node:zlib");
const size = 96,
  depth = 24;
const studyIds = [
  "STU-2026-0042",
  "STU-2026-0041",
  "STU-2026-0039",
  "STU-2026-0038",
  "STU-2026-0036",
];
function phantom(index, seed) {
  const data = Buffer.alloc(352 + size * size * depth * 2);
  data.writeInt32LE(348, 0);
  [3, size, size, depth, 1, 1, 1, 1].forEach((v, i) =>
    data.writeInt16LE(v, 40 + 2 * i),
  );
  data.writeInt16LE(4, 70);
  data.writeInt16LE(16, 72);
  [1, 1, 1, 2, 1, 1, 1, 1].forEach((v, i) => data.writeFloatLE(v, 76 + i * 4));
  data.writeFloatLE(352, 108);
  data.writeFloatLE(1, 112);
  data[123] = 2;
  data.write("Synthetic UI test phantom", 148);
  data.writeInt16LE(1, 254);
  [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2, 0].forEach((v, i) =>
    data.writeFloatLE(v, 280 + 4 * i),
  );
  data.write("n+1", 344);
  const centerX = 48 + ((seed % 3) - 1) * 3;
  const centerY = 48 + (((seed + 1) % 3) - 1) * 3;
  const centerZ = 12 + ((seed % 3) - 1);
  for (let z = 0; z < depth; z++)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const radius = Math.hypot(
          (x - centerX) / (40 + seed),
          (y - centerY) / (44 - seed),
          (z - centerZ) / 15,
        );
        const band =
          radius < 0.28 ? 0 : radius < 0.58 ? 1 : radius < 0.9 ? 2 : 3;
        const intensity =
          radius >= 1
            ? 0
            : [
                [800, 260, 540, 180],
                [300, 940, 650, 420],
                [520, 140, 840, 380],
              ][index][band] +
              z * 2;
        data.writeInt16LE(intensity, 352 + 2 * ((z * size + y) * size + x));
      }
  return gzipSync(data);
}
const modalities = ["dwi", "adc", "flair"];
function makeFixture(studyId, seed) {
  const urls = Object.fromEntries(
    modalities.map((modality) => [
      modality,
      `/fixture/${studyId}/${modality}.nii.gz`,
    ]),
  );
  const files = new Map(
    modalities.map((_, index) => [urls[modalities[index]], phantom(index, seed)]),
  );
  return {
    files,
    metadata: {
      series: modalities.map((modality) => ({
        modality: modality.toUpperCase(),
        file_url: urls[modality],
      })),
    },
    urls,
    depth,
  };
}
const fixtures = Object.fromEntries(
  studyIds.map((studyId, index) => [studyId, makeFixture(studyId, index)]),
);
const files = new Map(
  Object.values(fixtures).flatMap((fixture) => [...fixture.files.entries()]),
);
const primary = fixtures["STU-2026-0042"];
module.exports = {
  files,
  fixtures,
  metadata: primary.metadata,
  urls: primary.urls,
  depth,
  size,
};
