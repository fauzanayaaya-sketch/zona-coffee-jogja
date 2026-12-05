import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import {
  Plus,
  Minus,
  Scan,
  Layers3,
  Check,
  ChevronDown,
  ChevronUp,
  LocateFixed,
  Loader2,
} from "lucide-react";
import { attachAtlas } from "./atlas";
import { places, categoryOf } from "./model";

const bounds = L.latLngBounds(places.map((p) => p.point));
const iconCache = new Map();

function pinIcon(color) {
  let icon = iconCache.get(color);
  if (!icon) {
    icon = L.divIcon({
      className: "place-pin",
      iconSize: [27, 31],
      iconAnchor: [13, 29],
      html: '<span style="--pin:' + color + '"><i></i></span>',
    });
    iconCache.set(color, icon);
  }
  return icon;
}

const userPinIcon = L.divIcon({
  className: "user-pin",
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  html: "<span><i></i></span>",
});

function fit(map, locations, userPoint = null) {
  const points = locations.map((p) => p.point);
  if (userPoint) points.push(userPoint);
  if (!points.length) return;
  if (points.length === 1) {
    map.setView(points[0], 15, { animate: false });
    return;
  }
  map.fitBounds(L.latLngBounds(points), {
    padding: [38, 50],
    maxZoom: locations.length <= 1 ? 16 : 15,
    animate: false,
  });
}

export default function MapView({
  results,
  selected,
  onSelect,
  userLocation,
  radiusKm,
  locLoading,
  onLocate,
  recenterTick,
  children,
}) {
  const container = useRef(null),
    state = useRef(null),
    selection = useRef(onSelect);
  const [layers, setLayers] = useState(false),
    [base, setBase] = useState("atlas"),
    [legend, setLegend] = useState(false);
  const [mapWarning, setMapWarning] = useState("");
  selection.current = onSelect;

  useEffect(() => {
    const map = L.map(container.current, {
      zoomControl: false,
      attributionControl: false,
      minZoom: 11,
      maxZoom: 19,
      zoomSnap: 0.25,
      zoomDelta: 1,
      maxBounds: bounds.pad(1.4),
      maxBoundsViscosity: 0.9,
      preferCanvas: true,
    });
    map.fitBounds(bounds, { padding: [40, 50] });
    const atlas = attachAtlas(map);
    const detailed = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 19 },
    );
    const fail = () =>
      setMapWarning(
        "Peta jalan daring gagal dimuat. Pilih Atlas lokal untuk melanjutkan.",
      );
    detailed.on("tileerror", fail);
    atlas.layer.on("tileerror", () =>
      setMapWarning(
        "Sebagian peta dasar gagal dimuat. Coba tampilan Jalan daring.",
      ),
    );
    const userPane = map.createPane("userLocation");
    userPane.style.zIndex = 620;
    const userLayer = L.layerGroup().addTo(map);

    const group = L.markerClusterGroup({
      showCoverageOnHover: false,
      animate: false,
      chunkedLoading: true,
      removeOutsideVisibleBounds: true,
      maxClusterRadius: (z) => (z < 14 ? 32 : 26),
      spiderfyDistanceMultiplier: 1.5,
      iconCreateFunction: (c) => {
        const n = c.getChildCount(),
          size = n >= 20 ? 43 : n >= 8 ? 37 : 32;
        return L.divIcon({
          className:
            "group-pin " + (n >= 20 ? "dense" : n >= 8 ? "medium" : "few"),
          iconSize: [size, size],
          html: "<span>" + n + "</span>",
        });
      },
    });
    group.on("clusterclick", (e) => {
      const childMarkers = e.layer.getAllChildMarkers();
      const first = childMarkers[0].options.place;
      if (
        childMarkers.every(
          (m) =>
            m.options.place.point[0] === first.point[0] &&
            m.options.place.point[1] === first.point[1],
        )
      ) {
        selection.current(first);
      }
    });
    map.addLayer(group);
    const scale = L.control
      .scale({ position: "bottomright", imperial: false, maxWidth: 85 })
      .addTo(map);
    const resize = new ResizeObserver(() => {
      map.invalidateSize({ pan: false });
    });
    resize.observe(container.current);
    state.current = {
      map,
      group,
      userLayer,
      atlas,
      detailed,
      markers: new Map(),
      resultSig: null,
      radiusCircle: null,
    };
    return () => {
      resize.disconnect();
      atlas.remove();
      scale.remove();
      map.remove();
      state.current = null;
    };
  }, []);

  useEffect(() => {
    const s = state.current;
    if (!s) return;
    const { map, group, markers } = s;
    const sig = results
      .map((p) => p.id)
      .sort()
      .join(",");

    if (sig === s.resultSig) {
      for (const p of results) {
        const m = markers.get(p.id);
        if (m) m.options.place = p;
      }
      return;
    }

    s.resultSig = sig;
    group.clearLayers();
    markers.clear();
    const pins = results.map((p) => {
      const c = categoryOf(p);
      const marker = L.marker(p.point, {
        place: p,
        icon: pinIcon(c.color),
        title: p.name,
        alt: p.name,
        keyboard: true,
        riseOnHover: true,
      });
      const title = document.createElement("span");
      title.textContent = p.name;
      marker.bindTooltip(title, { direction: "top", offset: [0, -22] });
      marker.on("click", () => selection.current(marker.options.place));
      markers.set(p.id, marker);
      return marker;
    });
    group.addLayers(pins);

    const userPt = userLocation?.isNear
      ? [userLocation.lat, userLocation.lng]
      : null;
    if (results.length) {
      fit(map, results, radiusKm ? userPt : null);
    } else if (userPt) {
      map.setView(userPt, 14, { animate: false });
    }
  }, [results, userLocation, radiusKm]);

  useEffect(() => {
    const s = state.current;
    if (!s) return;
    const { userLayer } = s;
    userLayer.clearLayers();
    s.radiusCircle = null;

    if (!userLocation?.isNear) return;
    const pos = [userLocation.lat, userLocation.lng];

    if (radiusKm) {
      s.radiusCircle = L.circle(pos, {
        radius: radiusKm * 1000,
        color: "#244e3d",
        weight: 1.5,
        dashArray: "6 6",
        fillColor: "#336d57",
        fillOpacity: 0.07,
        interactive: false,
      }).addTo(userLayer);
    }

    if (userLocation.accuracy && userLocation.accuracy <= 1500) {
      L.circle(pos, {
        radius: Math.max(userLocation.accuracy, 25),
        color: "#2563eb",
        weight: 0,
        fillColor: "#2563eb",
        fillOpacity: 0.13,
        interactive: false,
      }).addTo(userLayer);
    }

    const userMarker = L.marker(pos, {
      icon: userPinIcon,
      pane: "userLocation",
      interactive: true,
      keyboard: false,
      title: "Lokasi kamu sekarang",
      alt: "Lokasi kamu sekarang",
    }).addTo(userLayer);
    userMarker.bindTooltip("Lokasi kamu sekarang", {
      direction: "top",
      offset: [0, -12],
    });
  }, [userLocation, radiusKm]);

  useEffect(() => {
    const s = state.current;
    if (!s || !recenterTick || !userLocation?.isNear) return;
    const pos = [userLocation.lat, userLocation.lng];
    if (s.radiusCircle) {
      s.map.fitBounds(s.radiusCircle.getBounds(), {
        padding: [28, 28],
        maxZoom: 15,
        animate: false,
      });
    } else {
      s.map.setView(pos, Math.max(s.map.getZoom(), 15), { animate: false });
    }
  }, [recenterTick, userLocation, radiusKm]);

  useEffect(() => {
    if (!selected) return;
    const { map, group, markers } = state.current;
    const m = markers.get(selected.id);
    if (!m) return;
    const shared = results.some(
      (p) =>
        p.id !== selected.id &&
        p.point[0] === selected.point[0] &&
        p.point[1] === selected.point[1],
    );
    map.setView(
      selected.point,
      shared ? map.getMaxZoom() : Math.max(map.getZoom(), 16),
      {
        animate: false,
      },
    );
    if (shared) group.getVisibleParent(m)?.spiderfy?.();
    group.zoomToShowLayer(m, () => {
      m.getElement()?.classList.add("chosen");
    });
    return () => {
      m.getElement()?.classList.remove("chosen");
    };
  }, [selected, results]);

  useEffect(() => {
    const { map, atlas, detailed } = state.current;
    if (base === "atlas") {
      detailed.remove();
      atlas.layer.addTo(map);
    } else {
      atlas.layer.remove();
      detailed.addTo(map);
    }
    atlas.showLabels(base === "atlas");
    setMapWarning("");
  }, [base]);

  return (
    <section className="map-wrap" aria-label="Peta tempat ngopi Jogja">
      <div
        className="map-host"
        ref={container}
        aria-label="Peta interaktif Yogyakarta"
      />
      <div className="map-caption">
        <span
          className={"map-live " + (userLocation?.isNear ? "is-gps" : "")}
        />
        <span>
          {userLocation?.isNear
            ? `Di sekitar lokasimu${radiusKm ? ` · ${radiusKm} km` : ""}`
            : "Yogyakarta dan sekitarnya"}
        </span>
      </div>
      <div className="map-controls">
        <button
          aria-label="Tampilkan pilihan peta dasar"
          aria-expanded={layers}
          className={"map-tool " + (layers ? "active" : "")}
          onClick={() => setLayers(!layers)}
        >
          <Layers3 size={19} />
        </button>
        {layers && (
          <div className="layer-menu">
            <strong>Peta dasar</strong>
            {[
              ["atlas", "Atlas lokal"],
              ["jalan", "Jalan daring"],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => {
                  setBase(id);
                  setLayers(false);
                }}
              >
                {label}
                {base === id && <Check size={16} />}
              </button>
            ))}
          </div>
        )}
        <div className="zoom-group">
          <button
            aria-label="Perbesar peta"
            onClick={() => state.current.map.zoomIn()}
          >
            <Plus size={20} />
          </button>
          <button
            aria-label="Perkecil peta"
            onClick={() => state.current.map.zoomOut()}
          >
            <Minus size={20} />
          </button>
        </div>
        <button
          className={
            "map-tool " + (userLocation?.isNear ? "is-located" : "")
          }
          aria-label={
            userLocation?.isNear
              ? "Fokus ke lokasi terkini"
              : "Gunakan lokasi terkini"
          }
          title={
            userLocation?.isNear
              ? "Fokus ke lokasi terkini"
              : "Gunakan lokasi terkini"
          }
          onClick={onLocate}
          disabled={locLoading}
        >
          {locLoading ? (
            <Loader2 size={19} className="spin" />
          ) : (
            <LocateFixed size={19} />
          )}
        </button>
        <button
          className="map-tool"
          aria-label="Tampilkan seluruh hasil di peta"
          title="Lihat seluruh hasil"
          onClick={() =>
            fit(
              state.current.map,
              results.length ? results : places,
              userLocation?.isNear && radiusKm
                ? [userLocation.lat, userLocation.lng]
                : null,
            )
          }
        >
          <Scan size={19} />
        </button>
        <div className="north" title="Utara">
          <b>U</b>
          <i />
        </div>
      </div>
      <div className={"legend " + (legend ? "expanded" : "")}>
        <button aria-expanded={legend} onClick={() => setLegend(!legend)}>
          <span className="legend-symbol">●</span> Legenda{" "}
          {legend ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>
        {legend && (
          <div>
            {userLocation?.isNear && (
              <p>
                <i className="demo-user" />
                Lokasi kamu sekarang
              </p>
            )}
            <p>
              <i className="demo-pin" />
              Satu tempat
            </p>
            <p>
              <b className="demo-cluster">8</b>Jumlah tempat berdekatan
            </p>
          </div>
        )}
      </div>
      {mapWarning && (
        <button className="map-warning" onClick={() => setMapWarning("")}>
          {mapWarning} ×
        </button>
      )}
      <div className="credits">
        {base === "atlas" && (
          <>
            <a href="https://openfreemap.org" target="_blank" rel="noreferrer">
              OpenFreeMap
            </a>{" "}
            ·{" "}
            <a href="https://openmaptiles.org" target="_blank" rel="noreferrer">
              OpenMapTiles
            </a>{" "}
            ·{" "}
          </>
        )}
        ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          OpenStreetMap
        </a>
      </div>
      {children}
    </section>
  );
}
