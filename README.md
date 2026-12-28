# BIOGRID 2.0

Simulator berbahasa Indonesia untuk menguji kapan pembelian tambahan limbah cair sawit (POME) memberi nilai ekonomi bagi pembangkit biogas. Pengguna langsung mencoba tanpa akun. Visual 3D menggambarkan proses konseptual. Hasil model tidak membuktikan kelayakan operasional atau penghematan nyata.

## Demo juri

[Panduan 90 detik dan skenario pribadi](docs/DEMO.md)

## Connect

Gunakan aplikasi Python atau paket lengkap Vercel untuk membuka /connect. Versi statis public/index.html hanya untuk simulator portabel. Jangan mengunggah ZIP sebagai satu berkas ke GitHub.

Pilih calon pemasok dari Tengkalat, buka profil, tinjau sumber, isi asumsi pengangkutan dan uji simulasi. Buka hasil di simulator untuk membandingkan strategi. Periksa juga /connect langsung setelah unggah. Uji POST /pair dari formulir. Peta mencoba EOX 2024 saat online untuk demo nonkomersial dan memakai Natural Earth lokal saat citra gagal. [Panduan peta](docs/connect/ATLAS.md). PIKSEL belum aktif sebagai lapisan.

[Ringkasan](docs/connect/SCOPE.md) · [Audit](docs/connect/AUDIT.md) · [Verifikasi](docs/connect/VERIFICATION.md)

## Pilih cara menjalankan

| Kebutuhan | Lokasi | Kemampuan |
| --- | --- | --- |
| Aplikasi lengkap | Python WSGI dari direktori utama | 11 parameter, perhitungan langsung dengan engine 1.1.0 |
| Demo offline atau hosting statis | [public/index.html](public/index.html) | 7 preset × 2.001 nilai surplus dari Rp0 sampai Rp2.000/kWh |
| Demo 90 detik | [Panduan demo](docs/PILOT_PLAN.md) | Coba Rp421 dan Rp422/kWh lalu pilih Proses terbatas |

## Lokal

Buka **Start BIOGRID.command** pada Mac atau jalankan dari direktori utama dengan Python 3.9+.

```sh
python3 -B app.py --open
```

Buka http://127.0.0.1:8765/ pada perangkat yang sama. Tekan Control+C di Terminal untuk berhenti. Tidak perlu instalasi paket untuk demo lokal. Gunakan browser modern yang mendukung modul JavaScript, DecompressionStream dan WebGL. Tambahkan `?flat=1` untuk skema 2D.

## Git dan deploy

Gunakan isi folder ini sebagai akar repositori baru. Periksa berkas sebelum mengunggah, termasuk .gitignore. Repositori privat disarankan karena kode dan parameter riset ada di sini. Akses situs diatur terpisah dari akses repositori. Siapa pun yang dapat membuka versi statis dapat menyalin data demo di dalamnya.

### Vercel untuk simulator lengkap

1. Ekstrak BIOGRID-Demo.zip. Unggah isinya ke repositori Git privat. Pastikan vercel.json, app.py, api/, engine/ dan web/ berada pada tingkat yang sama.
2. Di Vercel pilih Root Directory yang berisi vercel.json. Gunakan ./ jika berkas tersebut langsung berada di akar repositori. Pilih Framework Preset **Other**, matikan override Build Command dan Output Directory. vercel.json memilih web sebagai keluaran statis. Jangan arahkan Root Directory ke web atau public.
3. Deploy commit terbaru ke Production. Periksa URL unik deployment terlebih dahulu. Halaman / harus terbuka dan /config harus mengembalikan JSON. Coba Rp421 lalu Rp422 dan periksa volume 38.854,47 lalu 62.388 m³/tahun. Uji juga domain produksi.
4. Bila hanya alamat produksi yang 404, cek penetapan domain dan deployment Production. Jika keduanya gagal, cek commit yang dipakai dan daftar file di Build Output. Fungsi Python api/config.py, api/simulate.py dan api/pair.py menangani permintaan melalui WSGI. Procfile hanya untuk hosting WSGI terpisah.

Jika fungsi hitung sementara gagal, situs tetap menyediakan hasil engine Python untuk preset yang sama persis dengan nilai surplus bulat Rp0–2.000/kWh. Demo 90 detik memakai hasil tersimpan itu langsung. Perubahan parameter khusus memerlukan fungsi Python aktif. Jalankan `python3 -B portable.py` untuk memperbarui `web/preset-results.json` bersama file portabel setelah perubahan model atau preset.

Referensi [Vercel Python](https://vercel.com/docs/functions/runtimes/python/api-directory) dan [diagnosis 404](https://vercel.com/docs/errors/not_found).

### Aplikasi lengkap di layanan Python WSGI

Gunakan direktori utama, Python 3.12 pada Linux, dan variabel PORT dari penyedia. Procfile sudah tersedia. Jika penyedia meminta perintah terpisah, gunakan perintah instalasi berikut.

```sh
python -m pip install -r requirements.txt
```

Perintah mulai layanan web

```sh
gunicorn --bind 0.0.0.0:${PORT:-8000} app:application
```

Sajikan aplikasi dari akar domain. Halaman utama, GET /config dan POST /simulate harus dilayani aplikasi yang sama. Nonaktifkan pemilihan otomatis direktori statis bila menggunakan layanan Python. Uji dengan membuka Parameter lanjutan lalu mengubah kapasitas mesin menjadi nol. Pembelian adaptif harus menjadi nol.

### Demo statis

Pilih hanya direktori **public** sebagai direktori publik. File index.html sudah jadi dan memuat model 3D, logo, favicon, font, lisensi dan data demo. Tidak perlu perintah build. Jangan gunakan direktori web atau akar repositori sebagai direktori publik. Bila sumber aplikasi berubah, jalankan `python3 -B portable.py` dan sertakan public/index.html terbaru dalam commit berikutnya.

### Pemeriksaan

```sh
python3 -B -m unittest discover -s engine
python3 -B -m unittest discover -s tests
python3 -B tests/portable.py
node tests/scene.mjs
node tests/camera.mjs
```

Opsional untuk pengujian antarmuka dengan Node.js 22+, npm dan Chrome terpasang

```sh
npm install --no-save --package-lock=false linkedom playwright
node tests/controller.mjs
node tests/controller.mjs --file
python3 -B tests/run_browser.py
```

Periksa ulang ekspor JSON dengan `python3 -B replay.py skenario.json`. Untuk memulihkan rilis, deploy kembali commit terakhir yang sudah diuji. Tidak ada basis data yang perlu dimigrasikan.

## Sumber dan lisensi

Lihat [arsitektur](docs/ARCHITECTURE.md) dan [data sumber Bangka](engine/inputs.json) dari [Sodri & Septriana, 2022](https://doi.org/10.3390/en15197265). Lisensi [Three.js](web/vendor/three.LICENSE) dan [Inter](web/vendor/inter.LICENSE) disertakan. Matplotlib hanya diperlukan untuk membuat ulang grafik riset opsional, di luar aplikasi.

[Navigasi dan Motion](docs/NAVIGATION.md)
