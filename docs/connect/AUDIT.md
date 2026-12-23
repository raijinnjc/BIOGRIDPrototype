# BIOGRID Connect · Audit data dan layanan

23 Desember 2026 · Pulau Bangka · Dokumen kerja internal. Tanggal pemeriksaan dokumen tidak menunjukkan tanggal survei lapangan. Lihat [usulan PRD](SCOPE.md).

## Apa yang bisa ditunjukkan sekarang?

Cakupan persetujuan awal terdiri dari delapan lokasi PKS dan satu PLTBg tanpa titik tapak. [Registri implementasi](../../web/facilities.json) menambahkan tiga entri berdasarkan pemeriksaan sumber sekunder. Jumlahnya kini 10 lokasi dan 2 entri tanpa titik. Tabel awal menyimpan titik sumber. Pin BG01 memakai titik operator (−1,621789 dan 105,988442). Salah satu PKS berada di kompleks dengan pembangkitan biogas. Tidak ada bukti dari bahan ini bahwa suatu fasilitas menawarkan atau menerima POME luar. Tiada hubungan antarfasilitas yang dikonfirmasi. Posisi berikut dalam derajat desimal, **lintang kemudian bujur**. GeoJSON membalik urutannya. Tanda — berarti belum diketahui.

| ID audit | Tapak · perusahaan sesuai sumber | Wilayah dalam daftar | Lintang | Bujur | ID UML yang dilaporkan | Dasar |
|---|---|---|---:|---:|---|---|
| BG01 | Tengkalat · Gunung Pelawan Lestari, grup M.P. Evans | Bangka | −1.623630 | 105.988565 | PO1000006652 | I, K, M. Lihat perbedaan titik |
| BG02 | Fenyen Agro Lestari | Bangka | −1.808549 | 105.976557 | PO1000014237 | I, K |
| BG03 | Palmindo Mitra Lestari | Bangka | −1.989530 | 105.894590 | PO1000007535 | I |
| BG04 | Gemilang Cahaya Mentari | Bangka | −1.950306 | 105.789389 | PO1000008197 | I |
| BG05 | Putra Bangka Mandiri Mill · Putra Bangka Mandiri | Bangka Belitung | −2.16607 | 106.00452 | PO1000004527 | E baris 6 |
| BG06 | Bukit Perak · Bumi Permai Lestari | Bangka Belitung | −1.82015 | 105.55090 | PO1000001761 | E baris 5 |
| BG07 | Sawindo Kencana | Bangka Belitung | −2.07600 | 105.64793 | PO1000004516 | E baris 9 |
| BG08 | Maskapai Perkebunan Leidong West | Bangka Belitung | −1.90139 | 105.47639 | PO1000001372 | E baris 10 |
| BG09 | PLTBg Sungai Terlung · PT Bangka Biogas | Cengkong Abang, Mendobarat, Kab. Bangka | — | — | — | P, direktori saja |

Angka berasal dari publikasi sekunder. Konfirmasi datum, pembaruan, batas wilayah dan izin publikasi tiap sumber sebelum distribusi. Kabupaten tidak disimpulkan dari nama provinsi. Jangan menambahkan titik otomatis dari nama perusahaan. Kode BG merupakan kunci internal dan tidak menyatakan akreditasi.

- BG01. [M.P. Evans, bagian Bangka](https://www.mpevans.co.uk/plantations/operational-excellence/mills) mencantumkan GPS 01°37′18.44″ S dan 105°59′18.39″ E, yaitu −1.621789, 105.988442. Jarak sekitar 205 m dari titik I/K. Simpan dua observasi, satu entitas, prioritaskan titik operator untuk kompleks dan tampilkan perbedaan. Jangan merata-ratakan atau menempatkan pin kedua untuk digester. [Penjelasan operator](https://www.mpevans.co.uk/sustainability/environment/biogas-generation) mengaitkan pengolahan limbah dengan pembangkitan di Bangka. Email grup enquiries@mpevans.co.uk berasal dari laman operator tanpa tanggal publikasi. Ini kontak umum, bukan persetujuan. Output CPO dan PK tidak mengukur kapasitas penerimaan POME. Jangan cocokkan ID UML hanya dari nama.
- BG02. [Dokumen DLH Bangka, 8 Mei 2024](https://dlh.bangka.go.id/sites/default/files/anggaran/DATA%20DOKUMENTASI%20PELAKSANAAN%20PEMROSESAN%20DOKUMEN%20LINGKUNGAN%202024.pdf#page=2) menguraikan perkebunan. Lokasinya tidak digunakan sebagai alamat PKS.
- BG09. [Pemprov Kepulauan Bangka Belitung, 14 Mei 2018](https://babelprov.go.id/siaran_pers/peresmian-pltbg-sungai-terlung-masyarakat-berharap-berdampak-terhadap-peningkatan-ekonomi) menyebut 2 MW. Ini daya listrik historis, tidak mengukur kapasitas sisa m³/tahun, status operasi kini atau kecocokan POME luar. Jangan menyamakan BG09 dengan fasilitas [studi Sodri dan Septriana](https://www.mdpi.com/1996-1073/15/19/7265) tanpa bukti penghubung.
- Lainnya. Untuk seluruh catatan, volume tersedia, mutu, tarif, kapasitas sisa, ongkos logistik, rute dan kesediaan belum diketahui. Alamat rinci dan kontak lain belum ditetapkan. Jangan mengganti null dengan nol. Jangkang berada di Belitung Timur, di luar cakupan Pulau Bangka.

## Jejak sumber koordinat

- I · [IFFCO / ERCO, laporan Januari–Desember 2023](https://iffco.com/wp-content/uploads/2025/02/Emirates-Refining-Co-Ltd-ERCO.pdf). Baca kolom mill, UML ID, district, latitude dan longitude. Relasi pasokan minyak sawit dalam daftar tidak menyatakan aliran POME.
- K · [Kao, semester I 2025](https://www.kao.com/content/dam/sites/kao/www-kao-com/global/en/sustainability/pdf/progress-2025-001.pdf), entri 103 dan 604. Kecocokan dua daftar yang sama-sama merujuk UML tidak dihitung sebagai dua survei independen.
- E · [Evonik, Mill List 2024](https://www.evonik.com/content/dam/evonik/documents/Mill%20List%202024%20%281%29.pdf.coredownload.pdf#page=12), tabel yang memuat Bukit Perak dan Putra Bangka Mandiri. Koma desimal dinormalisasi. M dan P merujuk operator serta pemerintah di atas.
- [Rainforest Alliance](https://knowledge.rainforest-alliance.org/docs/the-universal-mill-list) dan [WRI](https://datasets.wri.org/datasets/universal-mill-list) mengarahkan ke UML. Belum mengimpor file master. ID pada tabel adalah kutipan daftar perusahaan. Ketersediaan daring tidak menetapkan izin redistribusi. GAPKI dan ESDM ditelusuri, belum ada bukti tambahan yang memastikan transaksi atau koordinat BG09. Sebelum rilis, cek versi, izin, atribusi serta ketelitian per entri.

## PIKSEL dan kompatibilitas

[Dokumentasi peta](https://piksel.big.go.id/en/docs/services/maps/) mencantumkan OpenStreetMap, ESRI World Imagery dan Rupabumi Indonesia di penampil. [Dokumentasi layanan](https://piksel.big.go.id/en/docs/services/web-services/) menjelaskan tiga layanan HTTPS. Daftar penampil tidak membuktikan publikasi layer pada OWS.

| Uji | Kegunaan | Bukti pada lingkungan ini |
|---|---|---|
| [WMS](https://ows.piksel.big.go.id/wms?SERVICE=WMS&REQUEST=GetCapabilities) | gambar GetMap | DNS gagal, XML belum diterima |
| [WMTS](https://ows.piksel.big.go.id/wmts?SERVICE=WMTS&REQUEST=GetCapabilities) | tile GetTile | DNS gagal, XML belum diterima |
| [WCS](https://ows.piksel.big.go.id/wcs?SERVICE=WCS&REQUEST=GetCapabilities) | analisis raster bila diperlukan | DNS gagal, XML belum diterima |

curl dengan Origin domain demo gagal resolusi host (kode 6). Akses web terpisah gagal memperoleh dokumen termasuk percobaan versi WMS 1.3.0, WMTS 1.0.0 dan WCS 2.0.1. Chrome headless gagal saat bootstrap Crashpad (1100). Ini keterbatasan pengujian, bukan kesimpulan layanan mati. Belum ada bukti respons TLS, CORS, nama layer, format, CRS, urutan sumbu, TileMatrixSet, cakupan, waktu citra, batas permintaan, atribusi, lisensi atau render.

Sebelum aktivasi, simpan metadata kemampuan dan tanggal pemeriksaan. Uji GetMap/GetTile pada area BG01 serta BG05, cek piksel bukan NoData, skala, CRS, posisi tapak dan orientasi. Periksa izin penggunaan di domain demo dan atribusi layer. Periksa CORS untuk fetch serta tekstur WebGL secara terpisah dari tampilan gambar biasa. Uji layar nyata, timeout, respons kosong dan putus jaringan. Jangan simpan tile atau menjalankan proxy untuk melewati pembatasan.

[Leaflet](https://leafletjs.com/reference.html) mendukung TileLayer.WMS, GeoJSON, kontrol DOM dan [pengelompokan marker](https://github.com/Leaflet/Leaflet.markercluster). Pilihan awal untuk peta 2D tanpa kewajiban WebGL. WMTS memerlukan pemeriksaan matriks dan adaptor. [MapLibre](https://maplibre.org/maplibre-gl-js/docs/examples/add-a-wms-source/) mendukung raster WMS dan gaya vektor, tetapi memerlukan pengujian WebGL, CORS dan tile yang sesuai. [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) menyediakan data domain publik untuk gambaran umum offline. Ekstrak ne_10m_land dan admin 1 tersedia lokal sebagai bangka.geojson dan province.geojson untuk konteks pantai dan provinsi. Ketelitiannya tidak sesuai untuk menentukan jalan atau tapak. Jalan dan perutean masih memerlukan audit tersendiri.

## Tambahan registri

[Daftar PZ Cussons April 2024, halaman 8](https://www.pzcussons.com/wp-content/uploads/2024/04/PZC-Palm-Oil-Supplier-Mill-List-April-2024-vf.pdf#page=8) memuat BG10 Mutiara Alam Lestari dan BG11 Mayang. BG12 Mutiara Sumber Energi dicatat dari [dokumen ESDM](https://ebtke.esdm.go.id/api/storage/2025/elibrary/file/xlYZhs1MO6_11022025023103.pdf#page=75) tanpa mengasumsikan koordinat pabrik sawit sebagai titik pembangkit. Periksa entri sources, coordinateSource dan note pada registri untuk setiap lokasi. Belum ada validasi lapangan.
