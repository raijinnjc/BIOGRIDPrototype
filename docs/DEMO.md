# BIOGRID · Demo untuk juri

## Riau dalam 90 detik

| Detik | Interaksi | Pertanyaan untuk juri |
| --- | --- | --- |
| 0–15 | Buka Riset dan tunjukkan umpan Lubuk Dalam yang naik dari 45,32% ke 95,19% acuan tahunan. | Apakah sisa terhadap acuan harus dibeli? |
| 15–30 | Di Demo, bandingkan Februari dengan Maret 2024 di Rohul. Lanjut ke mutu Sei Pagar. | Jika volume turun tetapi listrik naik, apa lagi yang perlu kita cek? |
| 30–45 | Di Lokasi, ganti garis lurus ke estimasi jalan pada 25 km. | Mengapa empat pasangan menjadi dua? |
| 45–65 | Di Panas, pertahankan penawaran Rp1.900/kg. Pilih Teoretis lalu Proksi 2023. | Mengapa margin satu rit berubah dari +Rp143.470 menjadi −Rp224.606? |
| 65–80 | Buka Bagi manfaat dan ubah kompensasi. | Apakah mengubah harga bisa menghapus kerugian gabungan? |
| 80–90 | Periksa bukti pasangan. Tutup dengan keputusan TUNDA. | Apakah sisa di sumber dan kebutuhan penerima terjadi pada hari yang sama? |

## Arsip Bangka

Pilih **Demo 90 detik** di Kasus Bangka. Tombol Lanjut dan Kembali atau panah keyboard mengatur tempo. Angka detik adalah saran durasi presentasi. Jika layar penuh tidak tersedia, langkah yang sama tampil di halaman. Akhiri demo untuk kembali ke skenario awal.

| Waktu | Tunjukkan | Pesan |
| --- | --- | --- |
| 0–15 detik | Penjualan historis | Listrik yang dijual di Bangka selama tiga tahun di bawah target. Data ini tidak menunjukkan penyebabnya. |
| 15–30 detik | Digester di model konseptual | Limbah cair sawit menghasilkan biogas untuk pembangkit. Bedakan listrik bruto dan neto. |
| 30–50 detik | Skenario acuan | Kalau surplus tidak dibayar, sekitar 38.854,47 m³ sudah cukup untuk target model. |
| 50–75 detik | Surplus hipotetis Rp1.575/kWh | Di atas biaya tambahan, model memilih 62.388 m³ jika kapasitas cukup. |
| 75–90 detik | Batas proses lalu Lihat sumber | Dengan harga yang sama dan ruang proses separuh, pembelian turun menjadi 31.194 m³. Defisit 507.828 kWh. Nilai dan kapasitas aktual masih perlu diperiksa. |

## Coba sendiri

- Tekan Ctrl K atau ⌘ K di Cortex untuk mencari tindakan. Coba **Buka Cortex**, lalu Rp421 dan Rp422. Pilih **Lihat hitungan** untuk memeriksa mengapa pembelian berubah. Grafik menampilkan sampel hasil Python, bukan interpolasi harga.
- Pada aplikasi lengkap, buka **Skenario saya**. Simpan dua kondisi dengan nama berbeda, centang keduanya lalu bandingkan. Maksimal 40 skenario per penyimpanan lokal. Data tidak tersinkron antarperangkat. Simpan ekspor JSON untuk cadangan.
- Impor menerima ekspor JSON BIOGRID versi model yang sama hingga 100 KB. Hanya sebelas masukan model yang dipakai ketika membuka kembali. Pilihan mitra dan rincian ongkos Connect tidak ikut disimpan di perpustakaan skenario. Hasil dihitung ulang. Hapus data lewat tombol Hapus atau pengaturan penyimpanan situs.
- Pada Connect, sembunyikan daftar untuk memperbesar peta desktop. Pilih pasangan, jalankan simulasi, lalu buka lagi Connect pada tab yang sama. Aplikasi berupaya memulihkan pilihan dan menghitung ulang rencana awal. Perubahan manual pada Cortex tidak mengubah data fasilitas.
- Versi HTML mandiri berisi tujuh preset acuan, uji harga surplus dan demo terpandu. Fitur Connect dan pustaka skenario memerlukan aplikasi lengkap.

## Pemeriksaan yang masih perlu dilakukan

Tinjau alur di Chrome, termasuk ukuran 360, 768, 1024 dan 1440 px, akses keyboard, tampilan penuh, kontrol kamera, pemuatan citra satelit, serta kecepatan interaksi. Minta peserta yang bersedia menjelaskan perubahan rekomendasi dan membedakan data pengamatan dari asumsi. Waktu 90 detik belum diuji bersama juri.

## Bukti lokal 24 Desember 2026

Lulus 11 uji engine, 20 uji aplikasi dan rute Python, 4 uji direktori serta 14.007 perbandingan portabel. Pengujian navigasi, kamera Three.js tanpa GPU, dan DOM simulasi lokal serta portabel lulus. Uji DOM lokal mencakup 64 permintaan WSGI, alur demo dan impor yang mengabaikan keluaran palsu. Peta diuji via DOM sintetis pada konfigurasi biasa, mobile dengan pengurangan gerak, dan tanpa Leaflet. Kejadian tile disimulasikan. Referensi aset HTML lokal diperiksa melalui WSGI. Chrome gagal membuka halaman pada Crashpad 1100. Belum ada klaim uji perangkat, deployment, atau validasi juri.
