# BIOGRID R07 — Riau Dynamic POME Allocation Framework

Jalankan dari folder ini dengan Python 3.10+ melalui `python3 -B app.py --open`. Server mendengarkan hanya di [127.0.0.1:8765](http://127.0.0.1:8765/). Pada Mac, buka Start BIOGRID.command. Tutup server lama di port yang sama sebelum berpindah versi.

## Demo IEC Riau

1. Buka [studi Riau](http://127.0.0.1:8765/allocation.html#riset) dan [demo Cortex dan Connect](http://127.0.0.1:8765/allocation.html#esai). Bandingkan umpan Lubuk Dalam dan listrik neto Rohul Sawit Industri. Uji mutu Sei Pagar tetap terpisah.
2. Pada [Lokasi](http://127.0.0.1:8765/allocation.html#jejaring), ubah garis lurus menjadi estimasi jalan pergi. Pada ambang 25 km jumlah pasangan turun dari empat ke dua. [Connect](http://127.0.0.1:8765/connect?view=all) menunjukkan titik fasilitas. Akses truk tangki belum diverifikasi.
3. Di [uji satu rit 20 m³](http://127.0.0.1:8765/allocation.html#panas) pilih penawaran Rp1.900/kg. Bandingkan margin teoretis Rp143.470, proksi 2023 −Rp224.606 dan proksi 2024 −Rp268.541. Proksi 2023 menjadi contoh awal. Pilih **Bagi manfaat** untuk memeriksa pengaruh kompensasi.
4. Unduh laporan JSON. Tekan **Periksa bukti pasangan** untuk melihat data yang masih diperlukan. Latihan alokasi 40 m³ pada Cortex dan Strategi menggunakan asumsi terpisah.
5. Bandingkan strategi dan ekspor skenario dari Cortex. [A](docs/R07/example-A.json), [B](docs/R07/example-B.json) dan [C](docs/R07/example-C.json) tetap dapat diimpor sebagai contoh lama. JSON esai hanya laporan.

Lihat [acuan data dan pengujian](docs/R07/IEC-Cortex-Connect.md).

## Menelusuri hasil

Buka [Riset](http://127.0.0.1:8765/allocation.html#riset) untuk melihat pengamatan historis, keterbatasan, dan sumber. [Register Riau](web/riau.json) mencatat lokasi kandidat. [Mesin alokasi](riau.py) membandingkan strategi untuk satu pasangan, sedangkan [eksperimen esai](essay.py) menguji biaya satu rit. Nilai panas dan emisi angkutan tidak membuktikan manfaat operasional atau pengurangan emisi bersih.

Tautan **Peta** mempertahankan konteks analisis. **Buka Cortex** kembali ke mode bukti. **Lanjut di Cortex** memulihkan asumsi yang tersimpan di tab untuk pasangan tersebut. Perhitungan yang mengubah asumsi memerlukan API Python.

## Arsip fungsi Bangka dan R06

Petunjuk di bawah berlaku untuk benchmark lama. Gunakan /bangka.html untuk Cortex tahunan, /connect?dataset=bangka untuk direktori historis dan /analytical untuk eksperimen R06. Versi portabel hanya memuat Bangka. Publikasi R07 memerlukan persetujuan terpisah.


Cortex berbahasa Indonesia untuk menguji kapan pembelian tambahan limbah cair sawit (POME) memberi nilai ekonomi bagi pembangkit biogas. Pengguna langsung mencoba tanpa akun. Visual 3D menggambarkan proses konseptual. Hasil model tidak membuktikan kelayakan operasional atau penghematan nyata.

## Demo juri

[Panduan 90 detik dan skenario pribadi](docs/DEMO.md)

## Connect

Buka /connect?dataset=bangka untuk direktori ini. Versi statis public/index.html hanya untuk Cortex portabel. Jangan mengunggah ZIP sebagai satu berkas ke GitHub.

Pilih calon pemasok dari Tengkalat, buka profil, tinjau sumber, isi asumsi pengangkutan dan uji simulasi. Buka hasil di Cortex untuk membandingkan strategi. Periksa juga /connect?dataset=bangka langsung setelah unggah. Uji POST /pair dari formulir. Peta mencoba EOX 2024 saat online untuk demo nonkomersial dan memakai Natural Earth lokal saat citra gagal. [Panduan peta](docs/connect/ATLAS.md). PIKSEL belum aktif sebagai lapisan.

[Ringkasan](docs/connect/SCOPE.md) · [Audit](docs/connect/AUDIT.md) · [Verifikasi](docs/connect/VERIFICATION.md)

## Pilihan untuk Bangka historis

| Kebutuhan | Lokasi | Kemampuan |
| --- | --- | --- |
| Aplikasi lengkap | Python WSGI dari direktori utama | 11 parameter, perhitungan langsung dengan engine 1.1.0 |
| Demo offline atau hosting statis | [public/index.html](public/index.html) | 7 preset × 2.001 nilai surplus dari Rp0 sampai Rp2.000/kWh |
| Demo 90 detik | [Panduan demo](docs/PILOT_PLAN.md) | Coba Rp421 dan Rp422/kWh lalu pilih Proses terbatas |

## Lokal

Buka **Start BIOGRID.command** pada Mac atau jalankan dari direktori utama dengan Python 3.10+.

```sh
python3 -B app.py --open
```

Buka http://127.0.0.1:8765/ pada perangkat yang sama. Tekan Control+C di Terminal untuk berhenti. Tidak perlu instalasi paket untuk demo lokal. Gunakan browser modern yang mendukung modul JavaScript, DecompressionStream dan WebGL. Tambahkan `?flat=1` untuk skema 2D.

## Pratinjau Vercel

Gunakan akar repositori dengan [vercel.json](vercel.json), folder web sebagai keluaran statis dan api untuk fungsi Python. Direktori public hanya memuat Bangka portabel. Uji URL pratinjau terpisah sebelum mempertimbangkan promosi ke produksi.

- Buka /allocation.html#panas, ubah 15 km menjadi 20 km dan cek POST /essay.
- Buka /allocation.html#sim, periksa TUNDA, lalu jalankan contoh simulasi melalui POST /allocate.
- Buka /connect?view=all dan periksa pemilihan lokasi. Periksa juga /bangka.html#sim dengan POST /simulate dan /analytical dengan POST /evaluate-route.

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
node --test tests/*.mjs
node tests/controller.mjs --file
python3 -B tests/run_browser.py
node tests/r07.cjs
# Dengan app.py berjalan di port 8765
node tests/essay.cjs
node tests/essay_map.cjs
node tests/refinement.cjs
```

Periksa ulang ekspor JSON dengan `python3 -B replay.py skenario.json`. Untuk memulihkan rilis, deploy kembali commit terakhir yang sudah diuji. Tidak ada basis data yang perlu dimigrasikan.

## Sumber dan lisensi

Lihat [arsitektur](docs/ARCHITECTURE.md) dan [data sumber Bangka](engine/inputs.json) dari [Sodri & Septriana, 2022](https://doi.org/10.3390/en15197265). Lisensi [Three.js](web/vendor/three.LICENSE) dan [Inter](web/vendor/inter.LICENSE) disertakan. Matplotlib hanya diperlukan untuk membuat ulang grafik riset opsional, di luar aplikasi.

[Navigasi dan Motion](docs/NAVIGATION.md)

## Batas pengalihan POME · R06

Buka [Batas POME](/analytical) pada aplikasi lengkap atau kunjungi
http://127.0.0.1:8765/analytical setelah menyalakan aplikasi lokal.
Eksperimen anonim memperlihatkan pengaruh jadwal, batas tagih, biaya rit diskret,
dan pembagian manfaat. Data historis Bangka tetap tersedia pada Cortex tahunan.

Dari profil kandidat Connect, **Buka batas POME** membawa identitas lokasi dan
parameter per rit atau per m³ yang telah dimasukkan. Volume dan kapasitas tahunan
tidak dikonversi menjadi jendela. **Buka Cortex tahunan** meneruskan alur Connect lama.
Ekspor analitis membawa input dan hasil turunan. Impor menghitung ulang dari input.
