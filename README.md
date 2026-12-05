# Zona Coffee Jogja

WebGIS untuk menjelajahi tempat ngopi dan nongkrong di Yogyakarta. Aplikasi React menggunakan Vite, Leaflet, serta peta dasar lokal dari OpenStreetMap melalui OpenFreeMap dan OpenMapTiles.

## Menjalankan aplikasi

Gunakan Node.js 22.12 atau lebih baru. Jalankan perintah berikut dari folder ini.

```sh
npm ci
npm run dev
```

Buka alamat lokal yang ditampilkan Vite. Untuk menguji versi produksi, jalankan `npm run build`, lalu `npm run preview`. Folder `dist/` dapat disajikan oleh hosting statis pada root domain.

## Memperbarui tempat

Letakkan satu workbook XLSX dan satu CSV di folder induk proyek. Importer menggunakan sheet `Semua Tempat (Rating 4+)`, mencocokkan kolom berdasarkan nama dan tempat berdasarkan tautan Google Maps. Konflik nilai antarberkas akan menunjukkan nama tempat yang perlu diperiksa. Setelah sumber diperbarui, jalankan:

```sh
npm run data
npm run build
```

Untuk sumber di folder lain gunakan `npm run data -- "path/ke/folder"`. Data yang dibaca oleh website tersedia di `src/data/places.json` dalam format GeoJSON. Pin menggunakan koordinat sumber. Filter wilayah mengikuti label pada berkas. Informasi jam, ulasan, dan rating mengikuti waktu pendataan.

## Struktur

- `scripts/import-places.mjs` membaca dan mencocokkan kedua sumber.
- `src/model.js` berisi pencarian, penyortiran, dan filter.
- `src/App.jsx` mengelola direktori, detail, dan simpanan perangkat.
- `src/MapView.jsx` menghubungkan peta, pengelompokan pin, dan daftar.
- `src/atlas.js` menggambar peta dasar dari ubin vektor regional dalam `public/atlas/`.
- `scripts/prepare-map.mjs` memperbarui atlas dari OpenFreeMap. Jalankan dengan Node.js di Windows yang memiliki curl.exe. Pembaruan daftar tempat di area yang sama cukup menggunakan importer.

Atlas bawaan mencakup lokasi dalam dataset dan area sekitar. Tampilan Jalan daring memakai layanan ubin standar OpenStreetMap dan memerlukan koneksi internet. Simpanan pengunjung berada di localStorage browser.
