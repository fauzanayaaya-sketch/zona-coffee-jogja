import L from "leaflet";

const atlasBase = `${import.meta.env.BASE_URL}atlas/`;
const atlasIndex = fetch(`${atlasBase}index.json`).then((response) =>
  response.json(),
);
const tiles = new Map();
const land = {
  wood: "#c3d5af",
  grass: "#d4dfbe",
  farmland: "#e2e5c8",
  wetland: "#d0dfce",
  residential: "#eae8db",
  school: "#e5e4cf",
  university: "#d8ddc8",
  college: "#d8ddc8",
  commercial: "#e8e2d5",
  retail: "#ebe2d6",
  industrial: "#e2dfd5",
  hospital: "#e9dbd3",
  pitch: "#c4d6b1",
  stadium: "#cad7b8",
  cemetery: "#ced6ba",
  nature_reserve: "#d0dcbd",
};
const streets = {
  motorway: 2.8,
  trunk: 2.8,
  primary: 2.4,
  secondary: 1.9,
  tertiary: 1.6,
  minor: 1.05,
  service: 0.75,
  path: 0.65,
  link: 1.4,
  rail: 1.2,
};
async function readTile(z, x, y) {
  const key = [z, x, y].join("/");
  if (!tiles.has(key)) {
    if (tiles.size >= 80) tiles.delete(tiles.keys().next().value);
    const task = fetch(`${atlasBase}${z}/${x}-${y}.json.gz`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Tile " + r.status);
        const bytes = await r.arrayBuffer();
        if (new Uint8Array(bytes)[0] !== 31)
          return JSON.parse(new TextDecoder().decode(bytes));
        const stream = new Blob([bytes])
          .stream()
          .pipeThrough(new DecompressionStream("gzip"));
        return new Response(stream).json();
      })
      .then((shapes) =>
        shapes.map((shape) => {
          let left = Infinity,
            top = Infinity,
            right = -Infinity,
            bottom = -Infinity;
          const pathBounds = [];
          for (const path of shape[2]) {
            let minX = Infinity,
              minY = Infinity,
              maxX = -Infinity,
              maxY = -Infinity;
            for (let i = 0; i < path.length; i += 2) {
              minX = Math.min(minX, path[i]);
              maxX = Math.max(maxX, path[i]);
              minY = Math.min(minY, path[i + 1]);
              maxY = Math.max(maxY, path[i + 1]);
            }
            left = Math.min(left, minX);
            right = Math.max(right, maxX);
            top = Math.min(top, minY);
            bottom = Math.max(bottom, maxY);
            if (shape[2].length > 1) pathBounds.push([minX, minY, maxX, maxY]);
          }
          return [...shape, [left, top, right, bottom], pathBounds];
        }),
      )
      .catch((e) => {
        tiles.delete(key);
        throw e;
      });
    tiles.set(key, task);
  }
  return tiles.get(key);
}
function trace(ctx, paths, close) {
  ctx.beginPath();
  for (const p of paths) {
    ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    if (close) ctx.closePath();
  }
}
function paint(ctx, shapes, scale, z) {
  const roads = [];
  for (const [layer, kind, paths, label] of shapes) {
    if (layer === "transportation") {
      if (streets[kind]) roads.push({ kind, paths });
      continue;
    }
    if (layer === "transportation_name") continue;
    if (layer === "waterway") {
      trace(ctx, paths, false);
      ctx.strokeStyle = "#95c8c9";
      ctx.lineWidth = (kind === "river" ? 2.8 : 1.1) / scale;
      ctx.stroke();
      continue;
    }
    const color =
      layer === "water"
        ? "#acd2d1"
        : layer === "building"
          ? z >= 17
            ? "#d9d5c6"
            : null
          : land[kind];
    if (!color) continue;
    trace(ctx, paths, true);
    ctx.fillStyle = color;
    ctx.fill("evenodd");
  }
  roads.sort((a, b) => streets[a.kind] - streets[b.kind]);
  const boost = Math.max(0.8, Math.min(2.2, 1 + (z - 13) * 0.17));
  for (const casing of [true, false]) {
    for (const { kind, paths } of roads) {
      const rank = streets[kind],
        major = rank >= 1.9;
      if (kind === "rail" && casing) continue;
      ctx.lineWidth = (rank * boost + (casing ? 1.2 : 0)) / scale;
      ctx.strokeStyle =
        kind === "rail"
          ? "#a4a39c"
          : casing
            ? major
              ? "#c9b790"
              : "#d6d2c4"
            : major
              ? "#fff0c2"
              : "#fffdf4";
      ctx.setLineDash(kind === "rail" ? [4 / scale, 3 / scale] : []);
      trace(ctx, paths, false);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
}
function streetLabels(ctx, shapes, scale, offsetX, offsetY) {
  const occupied = [];
  ctx.font = "500 11px Arial";
  ctx.textAlign = "center";
  for (const [layer, , paths, name] of shapes) {
    if (layer !== "transportation_name" || !name) continue;
    const width = ctx.measureText(name).width;
    for (const line of paths) {
      const mid = Math.floor(line.length / 4) * 2;
      if (mid < 2) continue;
      const x = line[mid] * scale - offsetX,
        y = line[mid + 1] * scale - offsetY;
      const radius = width / 2 + 6;
      if (
        x < radius ||
        x > 256 - radius ||
        y < 18 ||
        y > 238 ||
        occupied.some(
          ([a, b]) => Math.abs(x - a) < width + 14 && Math.abs(y - b) < 26,
        )
      )
        continue;
      let angle = Math.atan2(
        line[mid + 1] - line[mid - 1],
        line[mid] - line[mid - 2],
      );
      if (angle > Math.PI / 2) angle -= Math.PI;
      if (angle < -Math.PI / 2) angle += Math.PI;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.strokeStyle = "#f7f5e9";
      ctx.lineWidth = 3;
      ctx.strokeText(name, 0, 0);
      ctx.fillStyle = "#6c6a58";
      ctx.fillText(name, 0, 0);
      ctx.restore();
      occupied.push([x, y]);
      break;
    }
  }
}
const LocalAtlas = L.GridLayer.extend({
  createTile(coords, done) {
    const canvas = document.createElement("canvas"),
      dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.height = 256 * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#eeeddf";
    ctx.fillRect(0, 0, 256, 256);
    (async () => {
      const { index } = await atlasIndex;
      let s = Math.min(14, coords.z),
        x,
        y,
        ratio;
      for (; s >= 11; s--) {
        ratio = 2 ** (coords.z - s);
        x = Math.floor(coords.x / ratio);
        y = Math.floor(coords.y / ratio);
        const [l, t, r, b] = index[s];
        if (x >= l && x <= r && y >= t && y <= b) break;
      }
      if (s < 11) {
        done(null, canvas);
        return;
      }
      const scale = ratio / 16;
      const ox = (coords.x - x * ratio) * 256,
        oy = (coords.y - y * ratio) * 256;
      const intersects = ([l, t, r, b]) =>
        r * scale >= ox - 6 &&
        l * scale <= ox + 262 &&
        b * scale >= oy - 6 &&
        t * scale <= oy + 262;
      const shapes = [];
      for (const [layer, kind, paths, name, box, parts] of await readTile(
        s,
        x,
        y,
      )) {
        if (layer === "building" && coords.z < 17) continue;
        if (!intersects(box)) continue;
        const visible = parts.length
          ? paths.filter((_, i) => intersects(parts[i]))
          : paths;
        if (visible.length) shapes.push([layer, kind, visible, name]);
      }
      ctx.save();
      ctx.translate(-ox, -oy);
      ctx.scale(scale, scale);
      paint(ctx, shapes, scale, coords.z);
      ctx.restore();
      if (coords.z >= 15) streetLabels(ctx, shapes, scale, ox, oy);
      done(null, canvas);
    })().catch((e) => done(e, canvas));
    return canvas;
  },
});
export function attachAtlas(map) {
  const layer = new LocalAtlas({
    minZoom: 11,
    maxZoom: 19,
    keepBuffer: 1,
    updateWhenIdle: true,
  }).addTo(map);
  const labelPane = map.createPane("atlasLabels");
  labelPane.style.zIndex = 350;
  labelPane.style.pointerEvents = "none";
  const canvas = L.DomUtil.create("canvas", "atlas-labels", labelPane);
  let labels = [];
  function labelMap() {
    if (!map.getContainer().isConnected) return;
    const size = map.getSize(),
      dpr = Math.min(devicePixelRatio || 1, 2),
      z = map.getZoom();
    canvas.width = size.x * dpr;
    canvas.height = size.y * dpr;
    canvas.style.width = size.x + "px";
    canvas.style.height = size.y + "px";
    L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]));
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const occupied = [];
    const sites = [
      ["Tugu Jogja", "landmark", 110.36708, -7.7829],
      ["Keraton Yogyakarta", "landmark", 110.36355, -7.80528],
      ["UGM", "landmark", 110.374, -7.7713],
    ];
    for (const [name, kind, lng, lat] of [
      ...(z >= 15 ? sites : []),
      ...labels,
    ]) {
      if (z < 13 && ["hamlet", "neighbourhood", "quarter"].includes(kind))
        continue;
      const { x, y } = map.latLngToContainerPoint([lat, lng]);
      if (x < 12 || y < 12 || x > size.x - 10 || y > size.y - 10) continue;
      const big = kind === "city",
        text = big ? name : name.toLocaleUpperCase("id-ID");
      ctx.font = big
        ? "600 20px Georgia"
        : kind === "landmark"
          ? "italic 13px Georgia"
          : "600 " + (z >= 14 ? 11 : 10) + "px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const half = ctx.measureText(text).width / 2;
      const gap = z >= 15 ? 8 : 15;
      const box = [x - half - gap, y - 11, x + half + gap, y + 11];
      if (
        occupied.some(
          (b) =>
            b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1],
        )
      )
        continue;
      occupied.push(box);
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(247,246,233,.9)";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = big ? "#58634d" : "#6e7463";
      ctx.fillText(text, x, y);
    }
  }
  const ranks = {
    city: 0,
    town: 1,
    suburb: 2,
    village: 3,
    quarter: 4,
    neighbourhood: 5,
  };
  let disposed = false;
  atlasIndex
    .then(({ labels: items }) => {
      if (disposed) return;
      labels = items.sort((a, b) => (ranks[a[1]] ?? 6) - (ranks[b[1]] ?? 6));
      labelMap();
    })
    .catch(() => {});
  map.on("move resize zoomend", labelMap);
  return {
    layer,
    showLabels(visible) {
      canvas.hidden = !visible;
    },
    remove() {
      disposed = true;
      map.off("move resize zoomend", labelMap);
      canvas.remove();
    },
  };
}
