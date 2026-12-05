import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Armchair,
  ArrowUpRight,
  Bean,
  Bookmark,
  ChevronDown,
  Clock3,
  Coffee,
  Compass,
  Flame,
  Info,
  Laptop,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Soup,
  Star,
  Utensils,
  Wallet,
  Wine,
  X,
} from "lucide-react";
import MapView from "./MapView";
import Banner from "./Banner";
import {
  categories,
  categoryOf,
  initialFilters,
  matchPlaces,
  number,
  places,
  rating,
  villageOf,
} from "./model";
const icons = { Armchair, Coffee, Flame, Laptop, Soup, Utensils, Wine };
const unique = (values) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "id"));
const regions = unique(places.map((p) => p.region));
function CategoryMark({ place }) {
  const c = categoryOf(place),
    Icon = icons[c.icon];
  return (
    <span
      className="category-mark"
      style={{ "--ink": c.color, "--wash": c.bg }}
    >
      <Icon size={24} strokeWidth={1.65} />
    </span>
  );
}
function SaveButton({ saved, onClick, large = false }) {
  const label = saved ? "Hapus dari tersimpan" : "Simpan tempat";
  return (
    <button
      className={"save " + (saved ? "is-saved " : "") + (large ? "large" : "")}
      onClick={onClick}
      aria-label={label}
      aria-pressed={saved}
      title={label}
    >
      <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
      {large && (saved ? "Tersimpan" : "Simpan")}
    </button>
  );
}
function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog-inner">
        <header>
          <h2>{title}</h2>
          <button
            className="icon-btn"
            aria-label="Tutup dialog"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
function FilterDialog({ value, onApply, onClose, options }) {
  const [draft, setDraft] = useState(value);
  const scoped = places.filter(
    (p) => !draft.region || p.region === draft.region,
  );
  const districts = unique(scoped.map((p) => p.district));
  const villages = unique(
    scoped
      .filter((p) => !draft.district || p.district === draft.district)
      .map(villageOf),
  );
  const qty = matchPlaces({ ...options, filters: draft }).length;
  function set(k, v) {
    setDraft((prev) => ({
      ...prev,
      [k]: v,
      ...(k === "region"
        ? { district: "", village: "" }
        : k === "district"
          ? { village: "" }
          : {}),
    }));
  }
  const select = (k, label, items, all) => (
    <label className="field">
      {label}
      <span className="select-wrap">
        <select
          aria-label={label}
          value={draft[k]}
          onChange={(e) => set(k, e.target.value)}
        >
          <option value="">{all}</option>
          {items.map(([key, name]) => (
            <option value={key} key={key}>
              {name}
            </option>
          ))}
        </select>
        <ChevronDown size={15} />
      </span>
    </label>
  );
  return (
    <Dialog title="Filter tempat" onClose={onClose}>
      <div className="filter-form">
        {select(
          "category",
          "Kategori",
          Object.keys(categories).map((c) => [c, c]),
          "Semua kategori",
        )}
        {select(
          "region",
          "Wilayah",
          regions.map((v) => [v, v]),
          "Semua wilayah",
        )}
        <div className="two-fields">
          {select(
            "district",
            "Kemantren / Kapanewon",
            districts.map((v) => [v, v]),
            "Semua",
          )}
          {select(
            "village",
            "Kelurahan / Kalurahan",
            villages.map((v) => [v, v]),
            "Semua",
          )}
        </div>
        <fieldset>
          <legend>Rating minimum</legend>
          <div className="chips">
            {[
              ["", "Semua"],
              ["4.5", "4,5+"],
              ["4.8", "4,8+"],
              ["5", "5,0"],
            ].map(([v, t]) => (
              <button
                key={v}
                aria-pressed={draft.rating === v}
                className={draft.rating === v ? "chosen" : ""}
                onClick={() => set("rating", v)}
              >
                {t}
              </button>
            ))}
          </div>
        </fieldset>
        <footer>
          <button className="reset" onClick={() => setDraft(initialFilters)}>
            <RotateCcw size={15} /> Atur ulang
          </button>
          <button className="primary" onClick={() => onApply(draft)}>
            Tampilkan {qty} tempat
          </button>
        </footer>
      </div>
    </Dialog>
  );
}
function Detail({ place: p, onClose, saved, onSave, neighbors, onSelect }) {
  const c = categoryOf(p);
  const route = new URL("https://www.google.com/maps/dir/");
  route.searchParams.set("api", "1");
  route.searchParams.set("destination", p.point.join(","));
  return (
    <article className="detail" aria-label={"Detail " + p.name}>
      <button
        className="detail-close icon-btn"
        onClick={onClose}
        aria-label="Tutup detail"
      >
        <X size={17} />
      </button>
      <div className="detail-category">
        <CategoryMark place={p} />
        <span>{c.label}</span>
      </div>
      <h2>{p.name}</h2>
      <div className="detail-rating">
        <Star size={14} fill="currentColor" />
        <b>{rating(p.rating)}</b>
        <span>{number(p.reviews)} ulasan</span>
      </div>
      <div className="detail-lines">
        <p>
          <MapPin />
          <span>
            {p.address || p.region}
            <small>
              {[villageOf(p), p.district, p.region].filter(Boolean).join(" · ")}
            </small>
          </span>
        </p>
        {p.price && (
          <p>
            <Wallet />
            {p.price}
          </p>
        )}
        {p.hours && (
          <p>
            <Clock3 />
            <span>
              <small>Jam/status saat pendataan</small>
              {p.hours}
            </span>
          </p>
        )}
      </div>
      {neighbors.length > 1 && (
        <label className="field colocated">
          Tempat di titik ini ({neighbors.length})
          <span className="select-wrap">
            <select
              aria-label="Tempat di titik ini"
              value={p.id}
              onChange={(e) =>
                onSelect(neighbors.find((n) => n.id === e.target.value))
              }
            >
              {neighbors.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
      )}
      <div className="detail-actions">
        <a
          className="primary"
          target="_blank"
          rel="noreferrer"
          href={route.href}
        >
          Rute Google Maps <ArrowUpRight size={16} />
        </a>
        <SaveButton saved={saved} onClick={onSave} large />
      </div>
      <a className="place-source" href={p.url} target="_blank" rel="noreferrer">
        Profil tempat di Google Maps
      </a>
    </article>
  );
}
export default function App() {
  const [tab, setTab] = useState("map"),
    [query, setQuery] = useState(""),
    [filters, setFilters] = useState(initialFilters),
    [sort, setSort] = useState("reviews");
  const [dialog, setDialog] = useState(""),
    [selected, setSelected] = useState(null),
    [mobileList, setMobileList] = useState(false),
    [limit, setLimit] = useState(30);
  const [saved, setSaved] = useState(() => {
    try {
      return new Set(
        JSON.parse(localStorage.getItem("zona-coffee:saved") || "[]"),
      );
    } catch {
      return new Set();
    }
  });
  const listRef = useRef(null),
    lastFocus = useRef(null);
  useEffect(() => {
    try {
      localStorage.setItem("zona-coffee:saved", JSON.stringify([...saved]));
    } catch {}
  }, [saved]);
  function save(p) {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(p.id)) next.delete(p.id);
      else next.add(p.id);
      return next;
    });
  }
  const onlySaved = tab === "saved";
  const effectiveSaved = onlySaved ? saved : null;
  const results = useMemo(
    () =>
      matchPlaces({ query, filters, saved: effectiveSaved, onlySaved, sort }),
    [query, filters, effectiveSaved, onlySaved, sort],
  );
  useEffect(() => {
    setLimit(30);
    if (listRef.current) listRef.current.scrollTop = 0;
    setSelected(null);
  }, [results]);
  useEffect(() => {
    function handle(e) {
      if (e.key === "Escape") {
        setSelected(null);
        setMobileList(false);
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  function openPlace(p) {
    lastFocus.current = document.activeElement;
    setSelected(p);
    setMobileList(false);
  }
  function closePlace() {
    setSelected(null);
    if (lastFocus.current?.isConnected)
      lastFocus.current.focus({ preventScroll: true });
  }
  function switchTab(t) {
    setTab(t);
    setQuery("");
    setFilters(initialFilters);
    setSelected(null);
    setMobileList(t === "saved");
    setDialog("");
  }
  const active = Object.values(filters).filter(Boolean).length;
  function clear() {
    setQuery("");
    setFilters(initialFilters);
  }
  return (
    <div className="app-shell">
      <header className="topbar">
        <a
          className="brand"
          href="#peta"
          onClick={(e) => {
            e.preventDefault();
            switchTab("map");
          }}
        >
          <span className="brand-icon">
            <Bean size={24} />
          </span>
          <span>
            Zona Coffee <em>Jogja</em>
          </span>
        </a>
        <nav aria-label="Navigasi utama">
          <button
            className={tab === "map" ? "current" : ""}
            onClick={() => switchTab("map")}
          >
            <Compass /> <span>Eksplorasi</span>
          </button>
          <button
            className={onlySaved ? "current" : ""}
            onClick={() => switchTab("saved")}
          >
            <Bookmark /> <span>Tersimpan</span>
            {saved.size > 0 && <b>{saved.size}</b>}
          </button>
        </nav>
        <button
          className="about"
          onClick={() => setDialog("about")}
          aria-label="Tentang peta"
        >
          <Info size={17} />
          <span>Tentang peta</span>
        </button>
      </header>
      <main>
        <aside
          className={"sidebar " + (mobileList ? "mobile-open" : "")}
          aria-label="Direktori tempat"
        >
          <button className="back-map" onClick={() => setMobileList(false)}>
            <MapIcon size={15} /> Kembali ke peta <X size={16} />
          </button>
          {!onlySaved ? (
            <Banner count={places.length} regions={regions.length} />
          ) : (
            <div className="saved-banner">
              <Bookmark size={25} />
              <h1>Tempat tersimpan</h1>
              <p>{saved.size} tempat di perangkat ini</p>
            </div>
          )}
          <div className="search-area">
            <div className="search-row">
              <label className="search">
                <Search size={18} />
                <input
                  aria-label="Cari nama tempat atau area"
                  placeholder="Cari nama tempat atau area…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    aria-label="Hapus pencarian"
                    onClick={() => setQuery("")}
                  >
                    <X size={14} />
                  </button>
                )}
              </label>
              <button
                className={"filter-btn " + (active ? "has-filter" : "")}
                onClick={() => setDialog("filter")}
                aria-label={
                  "Filter tempat" + (active ? " (" + active + ")" : "")
                }
                title="Filter tempat"
              >
                <SlidersHorizontal size={18} />
                {active > 0 && <b>{active}</b>}
              </button>
            </div>
            <div className="quick-chips" aria-label="Kategori cepat">
              {[
                ["", "Semua"],
                ...Object.entries(categories).map(([k, v]) => [k, v.label]),
              ].map(([k, label]) => (
                <button
                  className={filters.category === k ? "on" : ""}
                  aria-pressed={filters.category === k}
                  key={k}
                  onClick={() => setFilters({ ...filters, category: k })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="results-head">
            <strong aria-live="polite">{number(results.length)} tempat</strong>
            <label className="sort">
              <select
                aria-label="Urutkan tempat"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="reviews">Ulasan terbanyak</option>
                <option value="rating">Rating tertinggi</option>
                <option value="name">Nama A–Z</option>
              </select>
              <ChevronDown size={13} />
            </label>
          </div>
          <div ref={listRef} className="results-list">
            {results.slice(0, limit).map((p) => (
              <article
                key={p.id}
                className={
                  "result " + (selected?.id === p.id ? "selected" : "")
                }
              >
                <button className="result-main" onClick={() => openPlace(p)}>
                  <CategoryMark place={p} />
                  <span className="result-copy">
                    <span className="type-name">{categoryOf(p).label}</span>
                    <strong>{p.name}</strong>
                    <span className="result-meta">
                      <Star size={12} fill="currentColor" />
                      <b>{rating(p.rating)}</b>
                      <span>({number(p.reviews)})</span>
                      <i /> <span>{p.region}</span>
                    </span>
                  </span>
                </button>
                <SaveButton saved={saved.has(p.id)} onClick={() => save(p)} />
              </article>
            ))}
            {results.length > limit && (
              <button className="load" onClick={() => setLimit((v) => v + 30)}>
                Muat lebih banyak <ChevronDown size={15} />
              </button>
            )}
            {!results.length && (
              <div className="empty">
                {onlySaved && !saved.size ? <Bookmark /> : <Search />}
                <h3>
                  {onlySaved && !saved.size
                    ? "Belum ada simpanan"
                    : "Tempat tidak ditemukan"}
                </h3>
                <p>
                  {onlySaved && !saved.size
                    ? "Ketuk ikon markah pada tempat yang ingin kamu kunjungi."
                    : "Coba nama lain atau longgarkan filter pencarian."}
                </p>
                <button
                  className="primary"
                  onClick={() =>
                    onlySaved && !saved.size ? switchTab("map") : clear()
                  }
                >
                  {onlySaved && !saved.size
                    ? "Jelajahi peta"
                    : "Hapus filter dan pencarian"}
                </button>
              </div>
            )}
          </div>
        </aside>
        <MapView results={results} selected={selected} onSelect={openPlace}>
          {selected && (
            <Detail
              place={selected}
              neighbors={results.filter(
                (p) =>
                  p.point[0] === selected.point[0] &&
                  p.point[1] === selected.point[1],
              )}
              onSelect={openPlace}
              onClose={closePlace}
              saved={saved.has(selected.id)}
              onSave={() => save(selected)}
            />
          )}
          {!selected && (
            <button
              className="mobile-directory"
              onClick={() => setMobileList(true)}
            >
              <Search size={17} /> Cari & lihat daftar <b>{results.length}</b>
            </button>
          )}
        </MapView>
      </main>
      {dialog === "filter" && (
        <FilterDialog
          value={filters}
          options={{ query, saved, onlySaved, sort }}
          onClose={() => setDialog("")}
          onApply={(f) => {
            setFilters(f);
            setDialog("");
          }}
        />
      )}
      {dialog === "about" && (
        <Dialog title="Tentang Zona Coffee Jogja" onClose={() => setDialog("")}>
          <div className="about-content">
            <p>
              Atlas tempat ngopi dan nongkrong berating 4,0 ke atas dalam
              pendataan Jogja. Pilih kelompok titik untuk memperbesar peta atau
              cari tempat lewat direktori.
            </p>
            <dl>
              {regions.map((r) => (
                <div key={r}>
                  <dt>{r}</dt>
                  <dd>{places.filter((p) => p.region === r).length} tempat</dd>
                </div>
              ))}
            </dl>
            <h3>Sumber lokasi</h3>
            <p>
              Lokasi berasal dari file Excel dan CSV yang dicocokkan berdasarkan
              tautan tempat. Titik mengikuti koordinat. Wilayah dan kecamatan
              mengikuti label di data sumber. Rating, ulasan, dan jam merupakan
              catatan saat pendataan.
            </p>
            <p className="source-line">
              Peta dasar menggunakan data © OpenStreetMap melalui OpenFreeMap
              dan OpenMapTiles.
            </p>
          </div>
        </Dialog>
      )}
    </div>
  );
}
