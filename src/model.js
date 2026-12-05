import data from "./data/places.json";
export const places = data.features.map((f) => ({
  ...f.properties,
  id: f.id,
  point: [f.geometry.coordinates[1], f.geometry.coordinates[0]],
}));
export const categories = {
  "Coffee Shop / Kafe": {
    label: "Kafe",
    color: "#336d57",
    bg: "#dfe9d9",
    icon: "Coffee",
  },
  "Angkringan / Warkop": {
    label: "Angkringan",
    color: "#a85b32",
    bg: "#f2e2cc",
    icon: "Flame",
  },
  "Warmindo / Burjo": {
    label: "Warmindo",
    color: "#997336",
    bg: "#efe8c9",
    icon: "Soup",
  },
  "Bar / Lounge / Pub": {
    label: "Bar & lounge",
    color: "#80506b",
    bg: "#eee1e8",
    icon: "Wine",
  },
  "Coworking Cafe": {
    label: "Coworking",
    color: "#466e7b",
    bg: "#dfe9e9",
    icon: "Laptop",
  },
  "Tempat Nongkrong Lainnya": {
    label: "Tempat nongkrong",
    color: "#65734b",
    bg: "#e5e9d6",
    icon: "Armchair",
  },
  "Restoran / Tempat Makan Nongkrong": {
    label: "Restoran",
    color: "#995d48",
    bg: "#efdfd2",
    icon: "Utensils",
  },
};
export function categoryOf(p) {
  return (
    categories[p.category] ?? {
      label: p.category,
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
};
export const number = (n) => n.toLocaleString("id-ID");
export const rating = (n) => n.toFixed(1).replace(".", ",");
export const villageOf = (p) => (p.village.startsWith("(") ? "" : p.village);
export const normalize = (s) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function matchPlaces({ query, filters, saved, onlySaved, sort }) {
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  return places
    .filter((p) => {
      if (onlySaved && !saved.has(p.id)) return false;
      if (filters.rating && p.rating < Number(filters.rating)) return false;
      if (
        ["category", "region", "district"].some(
          (k) => filters[k] && p[k] !== filters[k],
        )
      )
        return false;
      if (filters.village && villageOf(p) !== filters.village) return false;
      const text = normalize(
        [
          p.name,
          p.address,
          p.region,
          p.district,
          villageOf(p),
          p.category,
          p.type,
        ].join(" "),
      );
      return terms.every((t) => text.includes(t));
    })
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name, "id")
        : sort === "rating"
          ? b.rating - a.rating || b.reviews - a.reviews
          : b.reviews - a.reviews || b.rating - a.rating,
    );
}
