import data from "./data/places.json";

export const normalize = (s) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export const villageOf = (p) => (p.village.startsWith("(") ? "" : p.village);

export const places = data.features.map((f) => {
  const props = f.properties;
  const place = {
    ...props,
    id: f.id,
    point: [f.geometry.coordinates[1], f.geometry.coordinates[0]],
  };
  place._search = normalize(
    [
      place.name,
      place.address,
      place.region,
      place.district,
      villageOf(place),
      place.category,
      place.type,
    ].join(" "),
  );
  return place;
});

export const categories = {
  "Coffee Shop / Kafe": {
    label: "Kafe",
    shortDesc: "Kedai kopi, roastery, & ruang santai",
    color: "#336d57",
    bg: "#dfe9d9",
    icon: "Coffee",
  },
  "Angkringan / Warkop": {
    label: "Angkringan",
    shortDesc: "Angkringan khas Jogja & warung kopi",
    color: "#a85b32",
    bg: "#f2e2cc",
    icon: "Flame",
  },
  "Warmindo / Burjo": {
    label: "Warmindo",
    shortDesc: "Burjo, mi hangat, & tempat nongkrong",
    color: "#997336",
    bg: "#efe8c9",
    icon: "Soup",
  },
  "Bar / Lounge / Pub": {
    label: "Bar & lounge",
    shortDesc: "Lounge malam & tempat kumpul",
    color: "#80506b",
    bg: "#eee1e8",
    icon: "Wine",
  },
  "Coworking Cafe": {
    label: "Coworking",
    shortDesc: "Nyaman buat kerja & nugas",
    color: "#466e7b",
    bg: "#dfe9e9",
    icon: "Laptop",
  },
  "Tempat Nongkrong Lainnya": {
    label: "Tempat nongkrong",
    shortDesc: "Ruang kumpul & hangout santai",
    color: "#65734b",
    bg: "#e5e9d6",
    icon: "Armchair",
  },
  "Restoran / Tempat Makan Nongkrong": {
    label: "Restoran",
    shortDesc: "Makan bareng & nongkrong",
    color: "#995d48",
    bg: "#efdfd2",
    icon: "Utensils",
  },
};

export const featuredCategories = [
  "Coffee Shop / Kafe",
  "Angkringan / Warkop",
];

export const radiusOptions = [
  ["2", "2 km"],
  ["5", "5 km"],
  ["10", "10 km"],
  ["", "Semua"],
];

export function categoryOf(p) {
  return (
    categories[p.category] ?? {
      label: p.category,
      shortDesc: "",
      color: "#476553",
      bg: "#e4e9df",
      icon: "Coffee",
    }
  );
}

export const initialFilters = {
  category: "",
  region: "",
  district: "",
  village: "",
  rating: "",
  radius: "",
};

export const number = (n) => n.toLocaleString("id-ID");
export const rating = (n) => n.toFixed(1).replace(".", ",");

const RAD = Math.PI / 180;
export function distanceKm([lat1, lng1], [lat2, lng2]) {
  const dLat = (lat2 - lat1) * RAD;
  const dLng = (lng2 - lng1) * RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(km) {
  if (km == null || Number.isNaN(km)) return "";
  if (km < 0.05) return "< 50 m";
  if (km < 1) return Math.round((km * 1000) / 10) * 10 + " m";
  if (km < 10) return km.toFixed(1).replace(".", ",") + " km";
  if (km < 100) return km.toFixed(1).replace(".", ",") + " km";
  return number(Math.round(km)) + " km";
}

export function nearestDatasetKm(point) {
  let min = Infinity;
  for (const p of places) {
    const d = distanceKm(point, p.point);
    if (d < min) min = d;
  }
  return min;
}

export function isNearDataset(point, maxKm = 25) {
  return nearestDatasetKm(point) <= maxKm;
}

export function computeDistances(userLocation) {
  if (!userLocation) return null;
  const origin = [userLocation.lat, userLocation.lng];
  const map = new Map();
  for (const p of places) {
    map.set(p.id, distanceKm(origin, p.point));
  }
  return map;
}

export function matchPlaces({
  query,
  filters,
  saved,
  onlySaved,
  sort,
  distances,
}) {
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  const maxRadius = distances && filters.radius ? Number(filters.radius) : null;
  const matched = [];
  for (const p of places) {
    if (onlySaved && !saved.has(p.id)) continue;
    if (filters.rating && p.rating < Number(filters.rating)) continue;
    if (
      ["category", "region", "district"].some(
        (k) => filters[k] && p[k] !== filters[k],
      )
    )
      continue;
    if (filters.village && villageOf(p) !== filters.village) continue;
    const dist = distances ? distances.get(p.id) : null;
    if (maxRadius !== null && dist > maxRadius) continue;
    if (terms.length && !terms.every((t) => p._search.includes(t))) continue;
    matched.push(dist != null ? { ...p, distance: dist } : p);
  }
  return matched.sort((a, b) => {
    if (sort === "distance" && distances) {
      return (
        a.distance - b.distance ||
        b.rating - a.rating ||
        b.reviews - a.reviews
      );
    }
    if (sort === "name") return a.name.localeCompare(b.name, "id");
    if (sort === "rating") return b.rating - a.rating || b.reviews - a.reviews;
    return b.reviews - a.reviews || b.rating - a.rating;
  });
}
