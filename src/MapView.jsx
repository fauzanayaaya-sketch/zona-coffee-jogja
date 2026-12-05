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
} from "lucide-react";
import { attachAtlas } from "./atlas";
import { places, categoryOf } from "./model";
const bounds = L.latLngBounds(places.map((p) => p.point));
function fit(map, locations) {
  if (!locations.length) return;
  map.fitBounds(L.latLngBounds(locations.map((p) => p.point)), {
    padding: [38, 50],
    maxZoom: locations.length === 1 ? 16 : 15,
    animate: false,
  });
}
export default function MapView({ results, selected, onSelect, children }) {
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
    const group = L.markerClusterGroup({
      showCoverageOnHover: false,
      animate: false,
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
      const children = e.layer.getAllChildMarkers();
      const first = children[0].options.place;
      if (
        children.every(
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
    state.current = { map, group, atlas, detailed, markers: new Map() };
    return () => {
      resize.disconnect();
      atlas.remove();
      scale.remove();
      map.remove();
      state.current = null;
    };
  }, []);
  useEffect(() => {
    const { map, group, markers } = state.current;
    group.clearLayers();
    markers.clear();
    const pins = results.map((p) => {
      const c = categoryOf(p);
      const icon = L.divIcon({
        className: "place-pin",
        iconSize: [27, 31],
        iconAnchor: [13, 29],
        html: '<span style="--pin:' + c.color + '"><i></i></span>',
      });
      const marker = L.marker(p.point, {
        place: p,
        icon,
        title: p.name,
        alt: p.name,
        keyboard: true,
        riseOnHover: true,
      });
      const title = document.createElement("span");
      title.textContent = p.name;
      marker.bindTooltip(title, { direction: "top", offset: [0, -22] });
      marker.on("click", () => selection.current(p));
      markers.set(p.id, marker);
      return marker;
    });
    group.addLayers(pins);
    fit(map, results);
  }, [results]);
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
        <span className="map-live" />
        <span>Yogyakarta dan sekitarnya</span>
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
          className="map-tool"
          aria-label="Tampilkan seluruh hasil di peta"
          title="Lihat seluruh hasil"
          onClick={() =>
            fit(state.current.map, results.length ? results : places)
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
