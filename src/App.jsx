import React, {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  RefreshCw,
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
import Banner from "./Banner";
import StartScreen from "./StartScreen";
import {
  categories,
  categoryOf,
  computeDistances,
  formatDistance,
  initialFilters,
  matchPlaces,
  nearestDatasetKm,
  number,
  places,
  radiusOptions,
  rating,
  villageOf,
} from "./model";

const MapView = lazy(() => import("./MapView"));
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

function FilterDialog({ value, onApply, onClose, options, canFilterRadius }) {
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
        {canFilterRadius && (
          <fieldset>
            <legend>Jarak dari lokasimu</legend>
            <div className="chips">
              {radiusOptions.map(([v, t]) => (
                <button
                  key={v}
                  aria-pressed={draft.radius === v}
                  className={draft.radius === v ? "chosen" : ""}
                  onClick={() => set("radius", v)}
                >
                  {t}
                </button>
              ))}
            </div>
          </fieldset>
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

function Detail({
  place: p,
  onClose,
  saved,
  onSave,
  neighbors,
  onSelect,
  userLocation,
}) {
  const c = categoryOf(p);
  const route = new URL("https://www.google.com/maps/dir/");
  route.searchParams.set("api", "1");
  if (userLocation) {
    route.searchParams.set(
      "origin",
      `${userLocation.lat},${userLocation.lng}`,
    );
  }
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
        {p.distance != null && (
          <span className="detail-distance">
            · {formatDistance(p.distance)}
          </span>
        )}
      </div>
      <div className="detail-lines">
        {p.distance != null && (
          <p className="detail-distance-row">
            <Navigation />
            <span>
              <strong>{formatDistance(p.distance)}</strong> dari lokasimu saat
              ini
            </span>
          </p>
        )}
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
  const [started, setStarted] = useState(false);
  const [tab, setTab] = useState("map"),
    [query, setQuery] = useState(""),
    [filters, setFilters] = useState(initialFilters),
    [sort, setSort] = useState("reviews");
  const [dialog, setDialog] = useState(""),
    [selected, setSelected] = useState(null),
    [mobileList, setMobileList] = useState(false),
    [limit, setLimit] = useState(30);
  const [userLocation, setUserLocation] = useState(null);
  const [locStatus, setLocStatus] = useState("idle");
  const [locError, setLocError] = useState("");
  const [recenterTick, setRecenterTick] = useState(0);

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
    lastFocus = useRef(null),
    lastExploreFilters = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem("zona-coffee:saved", JSON.stringify([...saved]));
    } catch {}
  }, [saved]);

  const distances = useMemo(
    () => computeDistances(userLocation),
    [userLocation],
  );

  function save(p) {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(p.id)) next.delete(p.id);
      else next.add(p.id);
      return next;
    });
  }

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocStatus("error");
      setLocError("Browser ini tidak mendukung fitur lokasi terkini.");
      return;
    }
    setLocStatus("loading");
    setLocError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = pos.coords.accuracy;
        const nearestKm = nearestDatasetKm([lat, lng]);
        const isNear = nearestKm <= 25;
        const nextLoc = { lat, lng, accuracy, isNear, nearestKm };
        setUserLocation(nextLoc);
        setLocStatus("ready");
        setSort("distance");
        setRecenterTick((t) => t + 1);

        if (isNear) {
          const nextDistances = computeDistances(nextLoc);
          setFilters((prev) => {
            if (prev.radius) return prev;
            const inCategory = (p) =>
              !prev.category || p.category === prev.category;
            const countWithin = (km) =>
              places.filter(
                (p) => inCategory(p) && nextDistances.get(p.id) <= km,
              ).length;
            const smartRadius =
              countWithin(5) > 0 ? "5" : countWithin(10) > 0 ? "10" : "";
            return { ...prev, radius: smartRadius };
          });
        } else {
          setFilters((prev) =>
            prev.radius ? { ...prev, radius: "" } : prev,
          );
        }
      },
      (err) => {
        setLocStatus("error");
        if (err.code === 1) {
          setLocError(
            "Izin lokasi ditolak. Aktifkan izin lokasi di browser atau langsung pilih kategori.",
          );
        } else if (err.code === 2) {
          setLocError(
            "Posisi tidak terdeteksi saat ini. Pastikan GPS/lokasi perangkat aktif.",
          );
        } else if (err.code === 3) {
          setLocError(
            "Waktu deteksi lokasi habis. Coba lagi atau langsung pilih kategori.",
          );
        } else {
          setLocError("Gagal mendeteksi lokasi terkini. Silakan coba lagi.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  function clearLocation() {
    setUserLocation(null);
    setLocStatus("idle");
    setLocError("");
    setFilters((prev) => (prev.radius ? { ...prev, radius: "" } : prev));
    setSort((prev) => (prev === "distance" ? "reviews" : prev));
  }

  function handleMapLocate() {
    if (userLocation?.isNear) {
      setRecenterTick((t) => t + 1);
    } else {
      requestLocation();
    }
  }

  function chooseStartCategory(categoryKey) {
    let nextRadius = userLocation?.isNear ? filters.radius : "";
    if (nextRadius && distances) {
      const within = places.filter(
        (p) =>
          (!categoryKey || p.category === categoryKey) &&
          distances.get(p.id) <= Number(nextRadius),
      ).length;
      if (within === 0) {
        const within10 = places.filter(
          (p) =>
            (!categoryKey || p.category === categoryKey) &&
            distances.get(p.id) <= 10,
        ).length;
        nextRadius = within10 > 0 ? "10" : "";
      }
    }
    const nextFilters = {
      ...initialFilters,
      category: categoryKey,
      radius: nextRadius,
    };
    lastExploreFilters.current = nextFilters;
    setFilters(nextFilters);
    setQuery("");
    setSelected(null);
    setTab("map");
    setMobileList(false);
    if (userLocation) setSort("distance");
    setStarted(true);
  }

  const onlySaved = tab === "saved";
  const effectiveSaved = onlySaved ? saved : null;
  const results = useMemo(() => {
    if (!started) return [];
    return matchPlaces({
      query,
      filters,
      saved: effectiveSaved,
      onlySaved,
      sort,
      distances,
    });
  }, [started, query, filters, effectiveSaved, onlySaved, sort, distances]);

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

  function goHome() {
    setStarted(false);
    setTab("map");
    setSelected(null);
    setMobileList(false);
    setDialog("");
  }

  function switchTab(t) {
    setQuery("");
    setSelected(null);
    setDialog("");
    if (t === "saved") {
      if (tab === "map" && started) lastExploreFilters.current = filters;
      setFilters({ ...initialFilters });
      setTab("saved");
      setStarted(true);
      setMobileList(true);
    } else if (tab === "saved") {
      setTab("map");
      setMobileList(false);
      if (lastExploreFilters.current) {
        setFilters(lastExploreFilters.current);
      } else {
        setStarted(false);
      }
    } else {
      setTab("map");
      setMobileList(false);
    }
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
          href="#awal"
          onClick={(e) => {
            e.preventDefault();
            goHome();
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
        {!started ? (
          <StartScreen
            userLocation={userLocation}
            locStatus={locStatus}
            locError={locError}
            radius={filters.radius}
            onRadiusChange={(r) => setFilters((prev) => ({ ...prev, radius: r }))}
            onRequestLocation={requestLocation}
            onClearLocation={clearLocation}
            distances={distances}
            onChoose={chooseStartCategory}
          />
        ) : (
          <>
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

                {!onlySaved && (
                  <div className="location-strip">
                    {!userLocation ? (
                      <button
                        type="button"
                        className="loc-trigger"
                        onClick={requestLocation}
                        disabled={locStatus === "loading"}
                      >
                        {locStatus === "loading" ? (
                          <Loader2 size={15} className="spin" />
                        ) : (
                          <LocateFixed size={15} />
                        )}
                        <span>
                          {locStatus === "loading"
                            ? "Mendeteksi lokasi terkini…"
                            : "Gunakan lokasi terkini (posisi sekitar)"}
                        </span>
                      </button>
                    ) : (
                      <div className="loc-active">
                        <div className="loc-active-top">
                          <span className="loc-dot" />
                          <span className="loc-label">
                            {userLocation.isNear
                              ? "Lokasi terkini aktif"
                              : `Di luar Jogja (±${formatDistance(userLocation.nearestKm)})`}
                          </span>
                          <button
                            type="button"
                            className="loc-mini-btn"
                            onClick={requestLocation}
                            disabled={locStatus === "loading"}
                            aria-label="Perbarui lokasi"
                            title="Perbarui lokasi"
                          >
                            <RefreshCw
                              size={13}
                              className={locStatus === "loading" ? "spin" : ""}
                            />
                          </button>
                          <button
                            type="button"
                            className="loc-mini-btn"
                            onClick={clearLocation}
                            aria-label="Matikan lokasi terkini"
                            title="Matikan lokasi"
                          >
                            <X size={13} />
                          </button>
                        </div>
                        {userLocation.isNear && (
                          <div className="radius-pills" aria-label="Radius jarak">
                            {radiusOptions.map(([val, label]) => (
                              <button
                                type="button"
                                key={val}
                                className={filters.radius === val ? "on" : ""}
                                aria-pressed={filters.radius === val}
                                onClick={() =>
                                  setFilters({ ...filters, radius: val })
                                }
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {locError && (
                      <div className="loc-inline-err" role="alert">
                        <span>{locError}</span>
                        <button
                          type="button"
                          aria-label="Tutup pesan lokasi"
                          onClick={() => setLocError("")}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                )}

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
                <strong aria-live="polite">
                  {number(results.length)} tempat
                </strong>
                <label className="sort">
                  <select
                    aria-label="Urutkan tempat"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    {userLocation && <option value="distance">Terdekat</option>}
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
                    <button
                      className="result-main"
                      onClick={() => openPlace(p)}
                    >
                      <CategoryMark place={p} />
                      <span className="result-copy">
                        <span className="type-row">
                          <span className="type-name">
                            {categoryOf(p).label}
                          </span>
                          {p.distance != null && (
                            <span className="distance-pill">
                              {formatDistance(p.distance)}
                            </span>
                          )}
                        </span>
                        <strong>{p.name}</strong>
                        <span className="result-meta">
                          <Star size={12} fill="currentColor" />
                          <b>{rating(p.rating)}</b>
                          <span>({number(p.reviews)})</span>
                          <i /> <span>{p.region}</span>
                        </span>
                      </span>
                    </button>
                    <SaveButton
                      saved={saved.has(p.id)}
                      onClick={() => save(p)}
                    />
                  </article>
                ))}
                {results.length > limit && (
                  <button
                    className="load"
                    onClick={() => setLimit((v) => v + 30)}
                  >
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
                        : filters.radius
                          ? `Belum ada hasil dalam radius ${filters.radius} km. Coba perluas jarak atau ubah kategori.`
                          : "Coba nama lain atau longgarkan filter pencarian."}
                    </p>
                    <button
                      className="primary"
                      onClick={() =>
                        onlySaved && !saved.size
                          ? switchTab("map")
                          : filters.radius
                            ? setFilters({ ...filters, radius: "" })
                            : clear()
                      }
                    >
                      {onlySaved && !saved.size
                        ? "Jelajahi peta"
                        : filters.radius
                          ? "Tampilkan semua jarak"
                          : "Hapus filter dan pencarian"}
                    </button>
                  </div>
                )}
              </div>
            </aside>

            <Suspense
              fallback={
                <section className="map-wrap map-loading" aria-busy="true">
                  <div className="map-loading-box">
                    <Loader2 size={24} className="spin" />
                    <span>Menyiapkan peta Yogyakarta…</span>
                  </div>
                </section>
              }
            >
              <MapView
                results={results}
                selected={selected}
                onSelect={openPlace}
                userLocation={userLocation}
                radiusKm={
                  userLocation?.isNear && filters.radius
                    ? Number(filters.radius)
                    : null
                }
                locLoading={locStatus === "loading"}
                onLocate={handleMapLocate}
                recenterTick={recenterTick}
              >
                {selected && (
                  <Detail
                    place={selected}
                    userLocation={userLocation}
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
                    <Search size={17} /> Cari & lihat daftar{" "}
                    <b>{results.length}</b>
                  </button>
                )}
              </MapView>
            </Suspense>
          </>
        )}
      </main>

      {dialog === "filter" && (
        <FilterDialog
          value={filters}
          options={{ query, saved, onlySaved, sort, distances }}
          canFilterRadius={Boolean(userLocation?.isNear)}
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
              pendataan Jogja. Pilih kategori terlebih dahulu atau aktifkan
              lokasi terkini untuk menemukan kafe dan angkringan di sekitarmu.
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
