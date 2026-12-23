# BIOGRID Connect · Verifikasi lokal

Connect memakai direktori publik dan peta offline dari aset Natural Earth 1:10m yang tersedia di worktree. Peta memperlihatkan konteks geografis, bukan gerbang, akses truk, atau rute jalan. Leaflet dan MarkerCluster dibundel lokal dengan pemberitahuan lisensi. PIKSEL masih sebatas pemeriksaan metadata atas permintaan pengguna. Sumber fasilitas dan batasnya tercantum di profil. [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) · [Audit PIKSEL](AUDIT.md)

## Pemeriksaan yang lulus

| Perintah | Hasil |
|---|---|
| `python3 -B -m unittest discover -s engine -p 'test_*.py'` | 11 lulus. Audit mencakup 8 baris strategi dan 19.200 kondisi stress. |
| `python3 -B -m unittest discover -s tests -p 'test_*.py'` | 20 lulus dalam paket ini, termasuk 4 pemeriksaan rute Vercel lokal. Tidak ada deploy. Termasuk 10 uji Connect terhadap WSGI dalam memori, tarif, rit, hasil dua pihak, dan replay. |
| `node --test tests/connect_directory.mjs` | 4 lulus. Pemeriksaan poligon darat Bangka, sumber, jarak, filter dan arah pasangan. |
| `python3 -B tests/portable.py` | 14.007 hasil portabel cocok dengan model Python. |
| `node --check web/connect.mjs` | Sintaks valid. |

## Browser

`node tests/connect_browser.cjs` menyiapkan uji Connect hingga simulator pada 360, 390, 768, 1024 dan 1440 px. Uji ini memerlukan server lokal aktif serta Playwright dan Chrome yang terpasang. Dalam sesi ini, sandbox menolak bind loopback (`PermissionError: [Errno 1]`). Google Chrome juga berhenti sebelum halaman terbuka pada handshake Crashpad (`Permission denied (1100)`). Percobaan WebKit lokal tidak menghasilkan dokumen yang bisa diperiksa. Karena itu pemeriksaan visual, tangkapan layar, performa peta dan penerimaan browser belum terverifikasi.

Untuk mencoba dari Terminal biasa, jalankan `python3 -B app.py --open` dari folder BIOGRID dan buka menu **Connect**. Hasil Connect merupakan skenario. Kapasitas penerimaan POME eksternal dan kesediaan fasilitas belum dikonfirmasi.

Direktori implementasi mencakup 12 fasilitas. Sepuluh memiliki titik perkiraan atau titik kompleks dari sumber publik dan dua hanya muncul di daftar.

## Uji tambahan

Dengan linkedom (atau DOM_MODULE menunjuk modul lokal), jalankan `node tests/connect_map.mjs` dan ulangi dengan `--offline`. Keduanya lulus. DOM sintetis memeriksa Leaflet, cluster, penanda dan pemilihan, serta alur daftar saat pustaka peta gagal. Perhitungan memakai WSGI Python dalam memori. Uji ini tidak mengukur kecepatan perangkat. Uji camera.mjs, scene.mjs dan controller.mjs termasuk --file juga lulus.

UI UX Pro Max membantu memilih penanda geografis dan tata letak. Hallmark sloplint atas connect.css, connect.html, base.css dan tokens.css menghasilkan 0 FAIL, 0 REFLEX, 0 WARN. Render dilewati karena puppeteer-core tidak tersedia. Tinjauan Emil mencakup pembatalan pan, gerak terbatas dan panel seluler. Verifikasi visual tetap terbuka. Jalankan `python3 -B tests/run_browser.py` dengan Chrome dan Playwright untuk uji gabungan. Uji manual pergantian fokus keyboard, gestur peta, jaringan terputus dan pemulihan layanan pada perangkat demo.
