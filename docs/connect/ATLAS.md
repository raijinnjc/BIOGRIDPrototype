# Connect · Panduan peta dan seleksi

Buka /connect dan pilih pemasok atau penerima. Tengkalat adalah titik awal bawaan. Pilih fasilitas pada peta atau daftar. Panel merangkum arah kirim, jarak lurus dan informasi yang belum diketahui. Buka **Lokasi, kapasitas dan sumber** untuk memeriksa bukti atau **Uji biaya kirim** untuk memodelkan satu pasangan. **Bandingkan** menandai maksimal tiga pilihan terpisah.

## Peta dasar dan izin

Saat browser melaporkan koneksi, aplikasi mencoba [EOX::Maps](https://maps.eox.at/) dengan [WMTS Sentinel-2 cloudless 2024, EPSG:3857](https://qms.nextgis.com/geoservices/8941/). Atribusi pada peta menghubungkan penyedia dan [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Gunakan untuk demonstrasi nonkomersial. Tinjau izin kembali untuk layanan komersial. Permintaan tile mengungkap area peta dan alamat IP kepada penyedia. Aplikasi tidak mengirim formulir ke EOX dan tidak menyimpan salinan tile secara khusus. Layanan gratis memiliki pembatasan permintaan. Gunakan tombol Satelit untuk kembali ke Natural Earth atau mencoba lagi. Citra tahunan tidak memastikan gerbang, mutu, izin, akses jalan, atau kondisi terkini.

**PIKSEL** tetap terpisah dan belum diaktifkan sebagai sumber citra. Lihat [audit](AUDIT.md). Jika tile EOX gagal atau tidak termuat dalam 9,5 detik saat pembukaan, aplikasi mempertahankan peta lokal. Jika Leaflet gagal, gunakan daftar.

## Patokan geografis

Koordinat nama kota diperiksa pada 23 Desember 2026 dari artikel sekunder bertaut. Angka ditulis dalam lintang dan bujur. Label dapat disembunyikan saat bertabrakan dengan lokasi fasilitas. Titik kota hanya membantu orientasi. Perhitungan jarak tetap berdasarkan koordinat dalam [registri fasilitas](../../web/facilities.json).

| Kota | Lintang | Bujur |
|---|---:|---:|
| [Pangkalpinang](https://en.wikipedia.org/wiki/Pangkal_Pinang) | -2.133 | 106.117 |
| [Sungailiat](https://en.wikipedia.org/wiki/Sungailiat) | -1.855750 | 106.117611 |
| [Mentok](https://en.wikipedia.org/wiki/Muntok) | -2.000 | 105.083 |
| [Belinyu](https://en.wikipedia.org/wiki/Belinyu) | -1.633 | 105.767 |
| [Toboali](https://en.wikipedia.org/wiki/Toboali) | -2.99972 | 106.46556 |

## Pemeriksaan 23 Desember

- Emil design engineering, animate, interrupt-ui, mobile-native, animation-performance dan review-animations memandu transisi, penghentian gerak dan akses sentuh. Panel dapat ditutup saat masuk, kamera dapat dialihkan, penanda dipertahankan dan permintaan lama dibatalkan. UI UX Pro Max digunakan untuk jarak target sentuh.
- Hallmark sloplint atas connect.css, connect.html, base.css dan tokens.css menghasilkan 0 FAIL, 0 REFLEX dan 0 WARN. Render tidak berjalan karena puppeteer-core tidak tersedia.
- Uji DOM sintetis dengan Leaflet dan WSGI mencakup seleksi bergantian, poligon darat, radius 50 km, peralihan tile melalui kejadian sintetis, profil, perbandingan dan serah terima. Jalankan `node tests/connect_map.mjs`, lalu ulangi dengan `--mobile` dan `--offline`. Mode mobile menyimulasikan media query dan pengurangan gerak, tanpa mengukur tata letak.
- DNS sandbox tidak menjangkau EOX. Chrome berhenti pada bootstrap Crashpad 1100. Citra langsung, performa dan kehalusan visual belum terverifikasi. Jalankan `node tests/connect_browser.cjs` dengan server aktif, Playwright dan Chrome. Uji ini memblokir EOX untuk memeriksa peta lokal dan menghindari penyimpanan citra pihak ketiga. Uji manual terpisah perlu memastikan tile 2024 dan atribusi tampil di Bangka, tidak ada tumpang tindih, klik bergantian dapat mengalihkan kamera, tombol Escape bekerja, dan putus jaringan memulihkan peta lokal.
