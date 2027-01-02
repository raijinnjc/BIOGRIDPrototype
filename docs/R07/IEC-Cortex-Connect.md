# BIOGRID Cortex dan Connect

Perubahan ini mengikuti naskah BIOGRID_Visual_Cortex_Connect.docx, pratinjau delapan halaman dan paket BIOGRID_Aset_Prototipe_dan_Data.zip. Naskah, PDF dan ZIP asli tetap di luar direktori publik. Enam PNG asli dapat dibuka melalui Riset. Tangkapan layar memperlihatkan prototipe Bangka dan tidak mengukur operasi di Riau.

## Acuan perhitungan

- Tabel L1 dan L2 tercatat di web/riau.json. Dua tahun penuh Lubuk Dalam dibandingkan terhadap 120.000 m³ per tahun. Catatan hingga 18 November 2024 hanya dipakai dalam proksi panas. Catatan gas 2022 mengandung imputasi sehingga dikecualikan. Tiga bulan RSI pada lampiran dicocokkan dengan deret 12 bulan dari handoff.
- Tabel L3 dan L4 mendasari 30 jarak Haversine dengan jari-jari 6.371 km. Hanya empat estimasi Mapbox untuk kendaraan biasa yang tersedia. Dua memenuhi ambang ilustratif 25 km melalui jalan pergi. Jalan kembali dicatat terpisah. Ketiadaan estimasi tidak diartikan sebagai jarak nol.
- Tabel L5 dan L6 mendasari permintaan POST /essay versi IEC-L1-L6.1. Jarak pergi dan kembali yang dibulatkan berjumlah 26,935 km. Biaya memakai 26,934686 km sebelum pembulatan. Data COD Sei Buatan 2020 sebesar 56,177 kg/m³ tidak menjamin mutu saat tiba. Gas pembakar per m³ umpan dinormalisasi menurut suhu dan dikalikan kadar metana, nilai panas serta efisiensi. Penskalaan linear terhadap COD merupakan uji sensitivitas.
- Nilai panas memakai tiga pasangan harga penawaran dan nilai kalor cangkang. Setiap rit 20 m³ menanggung Rp851.808 ongkos angkut serta Rp200.000 biaya proses dan peluang sebelum biaya tambahan. Hasil dibulatkan saat ditampilkan. Harga transfer membagi margin antara pemasok dan penerima. Harga tersebut tidak mengubah margin gabungan.
- Data operasional beririsan, izin, harga jual bersih cangkang, rute truk dan dampak emisi bersih masih belum terverifikasi. Hasil riset tetap TUNDA. Emisi pembakaran solar hanya satu komponen. Contoh alokasi R07 dan kasus tahunan Bangka tetap berdiri sendiri.
- Klien lama dengan enam parameter tanpa versi memakai kontrak lama. Aplikasi saat ini selalu mengirim versi. Laporan JSON menyimpan asumsi dan hasil. Kirim ulang objek inputs ke POST /essay untuk mereproduksi hasil.

## Pengujian

Ikuti perintah README. tests/test_iec_data.py dan tests/iec_distances.mjs membandingkan perhitungan dengan empat CSV asli dalam tests/fixtures/iec. tests/essay.cjs menguji lima ukuran, pemulihan kegagalan API, pemilihan jarak dan energi, ekspor, serta peralihan ke Connect. tests/essay_map.cjs menguji peta dengan layanan luar diblokir. Penilaian kesiapan industri dan pengujian bersama operator masih diperlukan.
