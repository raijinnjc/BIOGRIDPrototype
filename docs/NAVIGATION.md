# Navigasi dan animasi BIOGRID

Navigasi utama selalu mengurutkan Kasus Bangka, Simulasi, Strategi dan Connect. Demo HTML mandiri menghilangkan Connect karena modul memerlukan server Python. Riset membuka riwayat. Tautan di kaki halaman membuka parameter ketika pengguna menyunting skenario dan sumber pada tampilan lain. Di Connect, jumlah titik berasal dari registri. Dasar peta membuka panel Lapisan.

Referensi tata letak mencakup [Linear](https://linear.app/) dan [Mapbox](https://www.mapbox.com/). Logo, tipografi dan warna tetap milik rancangan BIOGRID. Perangkat sempit memakai dua baris navigasi.

## Dependensi lokal

[Motion for JavaScript](https://motion.dev/docs/quick-start) 12.23.12 memakai lisensi MIT dalam web/vendor/motion.LICENSE. JavaScript biasa dan HTML portabel memakai berkas UMD yang sama. Tidak ada React atau dependensi CDN. Kode pustaka cocok byte demi byte setelah mengabaikan komentar versi dari dua arsip publik [A](https://github.com/AndreiVladu/VladulescuAndreiSite/blob/dd2cd97f8dc008019786457b9b59c2bb8a470e07/vendor/motion.min.js) dan [B](https://github.com/chaimaelakremi/ENITbook/blob/020d0e16d8fce7d07dadb087b028000ec89de005/src/ENITbook.Web/wwwroot/lib/motion/motion.js). SHA-256 berkas dalam paket adalah 6af3284d166048a8073840c7a1aae716e5c23532e6e6f98f0569a05e8139c801.

Motion menggerakkan garis tab, perpindahan ke perbandingan, pembaruan penjelasan dan pergantian profil. Perhitungan, navigasi dan pemilihan tetap berfungsi tanpa pustaka animasi. Preferensi pengurangan gerak memberi perpindahan langsung. Jalankan `node tests/navigation.mjs` untuk menguji perpindahan cepat dan pengurangan gerak dengan Motion dalam VM Node. Tes DOM tidak menilai kehalusan visual. Uji Chrome masih perlu memeriksa tumpang tindih navigasi, fokus keyboard, footer dan animasi pada perangkat sebenarnya.
