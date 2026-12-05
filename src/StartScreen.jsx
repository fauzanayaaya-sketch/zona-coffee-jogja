import React, { useMemo } from "react";
import {
  Armchair,
  ArrowRight,
  Coffee,
  Flame,
  Laptop,
  Loader2,
  LocateFixed,
  Navigation,
  RefreshCw,
  Soup,
  Utensils,
  Wine,
  X,
} from "lucide-react";
import {
  categories,
  featuredCategories,
  formatDistance,
  number,
  places,
  radiusOptions,
} from "./model";

const icons = { Armchair, Coffee, Flame, Laptop, Soup, Utensils, Wine };

export default function StartScreen({
  userLocation,
  locStatus,
  locError,
  radius,
  onRadiusChange,
  onRequestLocation,
  onClearLocation,
  distances,
  onChoose,
}) {
  const counts = useMemo(() => {
    const maxKm =
      userLocation?.isNear && distances && radius ? Number(radius) : null;
    const byCat = {};
    let total = 0;
    for (const p of places) {
      if (maxKm !== null && distances.get(p.id) > maxKm) continue;
      byCat[p.category] = (byCat[p.category] || 0) + 1;
      total++;
    }
    return { byCat, total, scoped: maxKm !== null };
  }, [userLocation, distances, radius]);

  const otherCategories = Object.keys(categories).filter(
    (k) => !featuredCategories.includes(k),
  );

  const countText = (catKey) => {
    const n = counts.byCat[catKey] || 0;
    if (counts.scoped) {
      return n > 0 ? `${number(n)} dalam ${radius} km` : `0 dalam ${radius} km`;
    }
    return `${number(n)} tempat`;
  };

  return (
    <section
      className="start-screen"
      aria-label="Pilih kategori tempat dan lokasi"
    >
      <div className="start-card">
        <header className="start-hero">
          <div className="start-eyebrow">
            <span /> YOGYAKARTA · PETA INTERAKTIF
          </div>
          <h1>
            Mau cari tempat apa hari ini<span>?</span>
          </h1>
          <p>
            Pilih kategori dulu agar peta lebih ringan dan cepat dibuka. Kamu
            juga bisa mengaktifkan lokasi terkini untuk melihat posisi sekitar.
          </p>
        </header>

        <div className="start-body">
          <div
            className={
              "start-location " +
              (userLocation ? "is-active" : locError ? "is-error" : "")
            }
          >
            <div className="start-loc-head">
              <span className="start-loc-icon" aria-hidden="true">
                {locStatus === "loading" ? (
                  <Loader2 size={20} className="spin" />
                ) : userLocation ? (
                  <Navigation size={19} />
                ) : (
                  <LocateFixed size={20} />
                )}
              </span>
              <div className="start-loc-copy">
                {userLocation ? (
                  <>
                    <strong>
                      {userLocation.isNear
                        ? "Lokasi terkini aktif"
                        : "Lokasi terdeteksi di luar Jogja"}
                    </strong>
                    <span>
                      {userLocation.isNear
                        ? counts.scoped
                          ? `${number(counts.total)} tempat ditemukan dalam radius ${radius} km dari posisimu.`
                          : "Tempat akan diurutkan dari yang terdekat dengan posisimu."
                        : `Jarak sekitar ${formatDistance(userLocation.nearestKm)} dari Jogja. Daftar tetap diurutkan dari yang terdekat.`}
                    </span>
                  </>
                ) : (
                  <>
                    <strong>Cari di sekitar lokasi terkini</strong>
                    <span>
                      {locStatus === "loading"
                        ? "Mendeteksi posisi GPS perangkatmu…"
                        : "Aktifkan lokasi agar tempat terdekat di sekitarmu langsung muncul."}
                    </span>
                  </>
                )}
              </div>
              <div className="start-loc-actions">
                {!userLocation ? (
                  <button
                    type="button"
                    className="loc-cta"
                    onClick={onRequestLocation}
                    disabled={locStatus === "loading"}
                  >
                    {locStatus === "loading" ? "Mendeteksi…" : "Lokasi terkini"}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={onRequestLocation}
                      disabled={locStatus === "loading"}
                      aria-label="Perbarui lokasi terkini"
                      title="Perbarui lokasi"
                    >
                      <RefreshCw
                        size={15}
                        className={locStatus === "loading" ? "spin" : ""}
                      />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={onClearLocation}
                      aria-label="Matikan lokasi terkini"
                      title="Matikan lokasi"
                    >
                      <X size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>

            {userLocation?.isNear && (
              <div className="start-radius" role="group" aria-label="Radius sekitar">
                <span>Radius sekitar:</span>
                <div className="chips">
                  {radiusOptions.map(([val, label]) => (
                    <button
                      type="button"
                      key={val}
                      className={radius === val ? "chosen" : ""}
                      aria-pressed={radius === val}
                      onClick={() => onRadiusChange(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {locError && (
              <p className="start-loc-error" role="alert">
                {locError}
              </p>
            )}
          </div>

          <div className="start-section">
            <h2 className="start-label">Pilihan populer</h2>
            <div className="start-featured">
              {featuredCategories.map((catKey) => {
                const c = categories[catKey];
                const Icon = icons[c.icon];
                return (
                  <button
                    type="button"
                    key={catKey}
                    className="featured-choice"
                    style={{ "--ink": c.color, "--wash": c.bg }}
                    onClick={() => onChoose(catKey)}
                  >
                    <span className="featured-top">
                      <span className="category-mark">
                        <Icon size={25} strokeWidth={1.7} />
                      </span>
                      <span className="choice-count">{countText(catKey)}</span>
                    </span>
                    <span className="featured-text">
                      <strong>{c.label}</strong>
                      <span>{c.shortDesc}</span>
                    </span>
                    <span className="featured-go">
                      Buka peta <ArrowRight size={15} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="start-section">
            <h2 className="start-label">Kategori lainnya</h2>
            <div className="start-others">
              {otherCategories.map((catKey) => {
                const c = categories[catKey];
                const Icon = icons[c.icon];
                return (
                  <button
                    type="button"
                    key={catKey}
                    className="other-choice"
                    style={{ "--ink": c.color, "--wash": c.bg }}
                    onClick={() => onChoose(catKey)}
                  >
                    <span className="other-icon">
                      <Icon size={17} strokeWidth={1.8} />
                    </span>
                    <span className="other-copy">
                      <strong>{c.label}</strong>
                      <small>{countText(catKey)}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="start-footer">
            <button
              type="button"
              className="show-all-link"
              onClick={() => onChoose("")}
            >
              Tampilkan semua{" "}
              {counts.scoped
                ? `${number(counts.total)} tempat di sekitar`
                : `${number(places.length)} tempat`}{" "}
              sekaligus <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
