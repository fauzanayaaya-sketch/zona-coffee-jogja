import ExcelJS from "exceljs";
import { parse } from "csv-parse/sync";
import { createHash } from "node:crypto";
import { readFile, readdir, mkdir, writeFile, rename } from "node:fs/promises";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const project = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = process.argv[2] ? resolve(process.argv[2]) : dirname(project);
const entries = await readdir(source);
function input(ext) {
  const files = entries.filter(
    (f) => f.toLowerCase().endsWith(ext) && !f.startsWith("~$"),
  );
  if (files.length !== 1)
    throw new Error("Diperlukan tepat satu berkas " + ext + " di " + source);
  return join(source, files[0]);
}
const workbook = new ExcelJS.Workbook();
await workbook.xlsx.readFile(input(".xlsx"));
const sheet = workbook
  .getWorksheet("Semua Tempat (Rating 4+)")
  .getSheetValues()
  .slice(1)
  .map((row) => row.slice(1));
const csv = parse(await readFile(input(".csv")), {
  bom: true,
  skip_empty_lines: true,
});
const fields = {
  "Nama Tempat": "name",
  Rating: "rating",
  "Jumlah Ulasan": "reviews",
  "Grup Kategori": "category",
  "Kategori Google Maps": "type",
  Wilayah: "region",
  "Kemantren/Kapanewon": "district",
  "Kelurahan/Kalurahan": "village",
  Alamat: "address",
  "Kisaran Harga": "price",
  "Info Jam/Status": "hours",
  Latitude: "lat",
  Longitude: "lng",
  "Link Google Maps": "url",
};
const records = new Map();
function importRows([header, ...rows], label) {
  for (const key of Object.keys(fields))
    if (!header.includes(key)) throw new Error("Kolom hilang: " + key);
  for (const [index, row] of rows.entries()) {
    if (!row.some((v) => v != null && v !== "")) continue;
    const place = {};
    for (const [column, key] of Object.entries(fields)) {
      const cell = row[header.indexOf(column)];
      const value = String(cell?.hyperlink ?? cell?.text ?? cell ?? "").trim();
      place[key] = ["rating", "reviews", "lat", "lng"].includes(key)
        ? value === ""
          ? NaN
          : Number(value)
        : value;
    }
    if (
      !place.name ||
      !/^https:\/\/www\.google\.com\/maps\//.test(place.url) ||
      !Number.isFinite(place.lat) ||
      Math.abs(place.lat) > 90 ||
      !Number.isFinite(place.lng) ||
      Math.abs(place.lng) > 180 ||
      !Number.isFinite(place.rating) ||
      place.rating < 0 ||
      place.rating > 5 ||
      !Number.isInteger(place.reviews) ||
      place.reviews < 0
    )
      throw new Error(label + " baris " + (index + 2) + " tidak valid");
    const previous = records.get(place.url);
    if (previous && JSON.stringify(previous) !== JSON.stringify(place))
      throw new Error("Perbedaan sumber untuk " + place.name + " di " + label);
    records.set(place.url, place);
  }
}
importRows(sheet, "Excel");
importRows(csv, "CSV");
const features = [...records.values()].map(({ lat, lng, ...properties }) => ({
  type: "Feature",
  id: createHash("sha256").update(properties.url).digest("hex").slice(0, 16),
  geometry: { type: "Point", coordinates: [lng, lat] },
  properties,
}));
const target = join(project, "src", "data", "places.json");
await mkdir(dirname(target), { recursive: true });
await writeFile(
  target + ".tmp",
  JSON.stringify({ type: "FeatureCollection", features }),
);
await rename(target + ".tmp", target);
console.log(
  "Excel:",
  sheet.length - 1,
  "CSV:",
  csv.length - 1,
  "Tempat unik:",
  features.length,
);
