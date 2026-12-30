# BIOGRID R07 — Riau Dynamic POME Allocation Framework

Jalankan dari folder ini dengan Python 3.10+ melalui `python3 -B app.py --open`. Server mendengarkan hanya di [127.0.0.1:8765](http://127.0.0.1:8765/). Pada Mac, buka Start BIOGRID.command. Tutup server lama di port yang sama sebelum berpindah versi.

## Demo IEC Riau

1. Mulai dari [Demo 5 langkah](http://127.0.0.1:8765/allocation.html#esai). Amati Agustus di Rohul Sawit Industri, lalu periksa bagaimana mutu membatasi umpan di Sei Pagar.
2. Buka [12 PKS di Connect](http://127.0.0.1:8765/connect?view=all). Empat pasangan berada di bawah 25 km garis lurus. Pilih Sei Intan atau Sei Buatan untuk melihat kelompoknya. Semua 30 pasangan riset masih TUNDA.
3. Pada [contoh panas 20 m³](http://127.0.0.1:8765/allocation.html#panas), bandingkan jarak jalan asumsi 15 dan 20 km di Rp600/kWh panas. Kembali ke 15 km, pilih **Bagi manfaat**, lalu coba Rp7.500/m³. Penerima rugi walaupun manfaat gabungan positif.
4. Unduh perhitungan ilustrasi sebagai JSON. Pilih **Periksa bukti pasangan** untuk kembali ke data riset. Untuk menguji parameter lain, pilih **Coba asumsi simulasi** di Simulator. Contoh alokasi R07 dengan pilihan 40 m³ memakai asumsi berbeda dari contoh esai satu rit.
5. Bandingkan strategi dan ekspor skenario dari Simulator. [A](docs/R07/example-A.json), [B](docs/R07/example-B.json) dan [C](docs/R07/example-C.json) tetap dapat diimpor sebagai contoh lama. JSON esai hanya laporan.

## Menelusuri hasil

Buka [Riset](http://127.0.0.1:8765/allocation.html#riset) untuk melihat pengamatan historis, keterbatasan, dan sumber. [Register Riau](web/riau.json) mencatat lokasi kandidat. [Mesin alokasi](riau.py) membandingkan strategi untuk satu pasangan, sedangkan [eksperimen esai](essay.py) menguji biaya satu rit. Nilai panas dan emisi angkutan tidak membuktikan manfaat operasional atau pengurangan emisi bersih.

Tautan **Peta** mempertahankan konteks analisis. **Buka diagnosis** kembali ke mode bukti. **Lanjut simulasi** memulihkan asumsi yang tersimpan di tab untuk pasangan tersebut. Perhitungan yang mengubah asumsi memerlukan API Python.

## Arsip fungsi Bangka dan R06

Petunjuk di bawah berlaku untuk benchmark lama. Gunakan /bangka.html untuk simulator tahunan, /connect?dataset=bangka untuk direktori historis dan /analytical untuk eksperimen R06. Versi portabel hanya memuat Bangka. Publikasi R07 memerlukan persetujuan terpisah.


Simulator berbahasa Indonesia untuk menguji kapan pembelian tambahan limbah cair sawit (POME) memberi nilai ekonomi bagi pembangkit biogas. Pengguna langsung mencoba tanpa akun. Visual 3D menggambarkan proses konseptual. Hasil model tidak membuktikan kelayakan operasional atau penghematan nyata.

## Demo juri

[Panduan 90 detik dan skenario pribadi](docs/DEMO.md)

## Connect

Buka /connect?dataset=bangka untuk direktori ini. Versi statis public/index.html hanya untuk simulator portabel. Jangan mengunggah ZIP sebagai satu berkas ke GitHub.

Pilih calon pemasok dari Tengkalat, buka profil, tinjau sumber, isi asumsi pengangkutan dan uji simulasi. Buka hasil di simulator untuk membandingkan strategi. Periksa juga /connect?dataset=bangka langsung setelah unggah. Uji POST /pair dari formulir. Peta mencoba EOX 2024 saat online untuk demo nonkomersial dan memakai Natural Earth lokal saat citra gagal. [Panduan peta](docs/connect/ATLAS.md). PIKSEL belum aktif sebagai lapisan.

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
node tests/controller.mjs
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
dan pembagian manfaat. Data historis Bangka tetap tersedia pada simulator tahunan.

Dari profil kandidat Connect, **Buka batas POME** membawa identitas lokasi dan
parameter per rit atau per m³ yang telah dimasukkan. Volume dan kapasitas tahunan
tidak dikonversi menjadi jendela. **Buka simulator tahunan** meneruskan alur Connect lama.
Ekspor analitis membawa input dan hasil turunan. Impor menghitung ulang dari input.
