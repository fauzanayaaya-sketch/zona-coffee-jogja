// Build a small offline street atlas for the directory's area from OpenFreeMap.
import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
const run = promisify(execFile);
const atlas = new URL("../public/atlas/", import.meta.url);
const get = async (url) =>
  (
    await run(
      "curl.exe",
      [
        "-fLsS",
        "--retry",
        "2",
        "--max-time",
        "35",
        "-A",
        "ZonaCoffeeJogja/1.0 (Yogyakarta city atlas)",
        url,
      ],
      { encoding: "buffer", maxBuffer: 7_000_000 },
    )
  ).stdout;
const info = JSON.parse(await get("https://tiles.openfreemap.org/planet"));
const tiles = [];
const regions = {
  11: [110.04, -7.99, 110.69, -7.54],
  12: [110.16, -7.95, 110.57, -7.6],
  13: [110.23, -7.91, 110.52, -7.67],
  14: [110.318, -7.871, 110.465, -7.702],
};
const tileX = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z);
const tileY = (lat, z) =>
  Math.floor(
    ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z,
  );
const labels = new Map();
const index = {};
for (const [s, b] of Object.entries(regions)) {
  const z = Number(s);
  const bounds = [
    tileX(b[0], z),
    tileY(b[3], z),
    tileX(b[2], z),
    tileY(b[1], z),
  ];
  index[z] = bounds;
  for (let x = bounds[0]; x <= bounds[2]; x++)
    for (let y = bounds[1]; y <= bounds[3]; y++) tiles.push({ z, x, y });
}
const layers = [
  "landcover",
  "landuse",
  "park",
  "water",
  "waterway",
  "building",
  "transportation",
  "transportation_name",
  "place",
];
let total = 0;
async function worker() {
  for (let t; (t = tiles.shift());) {
    const { x, y, z } = t;
    const url = info.tiles[0]
      .replace("{z}", z)
      .replace("{x}", x)
      .replace("{y}", y);
    const raw = await get(url);
    total += raw.length;
    if (total > 50_000_000)
      throw new Error("Region exceeds offline tile budget");
    const vt = new VectorTile(new Pbf(raw));
    const shapes = [];
    for (const name of layers) {
      const layer = vt.layers[name];
      if (!layer) continue;
      for (let i = 0; i < layer.length; i++) {
        const f = layer.feature(i),
          p = f.properties;
        if (name === "place" && p.name) {
          const xy = f.toGeoJSON(x, y, z).geometry.coordinates;
          const id = [p.name, ...xy.map((c) => c.toFixed(3))].join("|");
          labels.set(id, [p.name, p.class, ...xy]);
          continue;
        }
        if (
          name === "place" ||
          (name === "building" && z < 14) ||
          (name === "transportation_name" && !p.name)
        )
          continue;
        const paths = f
          .loadGeometry()
          .map((path) =>
            path.flatMap((pt) => [
              Math.round((pt.x * 4096) / f.extent),
              Math.round((pt.y * 4096) / f.extent),
            ]),
          );
        shapes.push([
          name,
          p.class || "",
          paths,
          name === "transportation_name" ? p.name : "",
        ]);
      }
    }
    const path = new URL(z + "/", atlas);
    await mkdir(path, { recursive: true });
    await writeFile(
      new URL(x + "-" + y + ".json.gz", path),
      gzipSync(JSON.stringify(shapes), { level: 9 }),
    );
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
await writeFile(
  new URL("index.json", atlas),
  JSON.stringify({
    index,
    labels: [...labels.values()],
    source: info.tiles[0],
  }),
);
console.log("Atlas ready;", Math.round(total / 1024), "KiB of source tiles.");
