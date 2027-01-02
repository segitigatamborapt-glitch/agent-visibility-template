# Panduan Repositori (Bahasa Indonesia)

Repositori ini berisi dua hal yang berbeda:

1. **Dokumen usaha ayam KUB Adeva Farm**: dashboard PDF, gambar kandang, dan RAB Excel. Ini yang dipakai untuk usaha.
2. **Template situs web "Agent Visibility"** dari Cloudflare: kode program bawaan repositori. Tidak ada hubungannya dengan usaha ayam dan tidak perlu diubah.

Kode program (file `.ts`, `.json`, `.jsonc`) tetap berbahasa Inggris karena dibaca oleh komputer. Nama perintah dan nama paket di dalamnya tidak boleh diterjemahkan, karena program akan rusak.

---

## 1. Dokumen usaha ayam KUB

| Folder / file | Isi |
|---|---|
| `dashboard-kub/Dashboard-Ayam-KUB-Petelur-Adeva-Farm.pdf` | Cetakan dashboard studi kelayakan ayam KUB petelur 10.000 ekor: modal awal, untung rugi, skenario, penetasan sendiri, pakan sendiri (jagung 1 ha, resep ransum A/B/C, racikan telur terbaik T1/T2/T3 dan kebutuhan pakan harian), mitigasi risiko, riset pasar, perencanaan, dan asumsi. Versi interaktif (slider bisa digeser) ada di tautan artifact Claude. |
| `kandang-kub-2000/RAB-Kandang-Ayam-KUB-2000-Ekor-Konawe-Selatan.xlsx` | RAB kandang standar 2.000 ekor di lahan 1 ha, harga acuan Kabupaten Konawe Selatan (sekitar Rp 1,02 miliar termasuk bangunan pendukung). |
| `kandang-kub-2000/RAB-HEMAT-Kandang-Ayam-KUB-2000-Ekor-Konawe-Selatan.xlsx` | RAB versi hemat: rangka kayu di atas umpak, atap seng (sekitar Rp 355 juta untuk 2.000 ekor, sekitar Rp 232 juta untuk tahap 1 berisi 1.000 ekor). |
| `kandang-kub-2000/gambar/G-01-rencana-tapak.png` | Rencana tapak: tata letak kandang dan bangunan di lahan 1 ha. |
| `kandang-kub-2000/gambar/G-02-denah-kandang.png` | Denah kandang. |
| `kandang-kub-2000/gambar/G-03-potongan-A-A.png` | Gambar potongan melintang kandang. |
| `kandang-kub-2000/gambar/G-04-tampak-samping-depan.png` | Tampak samping dan tampak depan. |
| `kandang-kub-2000/gambar/G-05-detail-pondasi.png` | Detail pondasi. |
| `kandang-kub-2000/gambar/gambar-kandang-2000-ekor.pdf` | Kelima gambar di atas dalam satu file PDF. |
| `masterplan-4ha/MP-01-masterplan-4ha.png` | Masterplan lahan 4 ha (100 x 400 m) sesuai sketsa pemilik: zona servis, zona kandang semi umbaran, zona kotor, kebun jagung, embung, sungai, pagar harmonika. |
| `masterplan-4ha/MP-02-zona-servis-kandang-kotor.png` | Tata letak 245 m pertama dari jalan: bangunan servis, 6 kandang + umbaran, zona kotor, alur kerja. |
| `masterplan-4ha/MP-03-neraca-lahan-dan-rab.png` | Neraca luas lahan, alur pakan-kompos, perkiraan manfaat, rekap RAB. |
| `masterplan-4ha/Masterplan-Lahan-4-Ha-Adeva-Farm.pdf` | Ketiga gambar masterplan dalam satu file PDF. |
| `desain-konstruksi/gambar-teknik/GT-00-Masterplan-Kawasan-4-Ha.dxf` | Masterplan AutoCAD: MP-01 masterplan 4 ha skala 1:500 (kertas A0) dengan neraca lahan dan potongan kawasan, MP-02 rencana tapak zona servis 1:200 dengan tabel koordinat pematokan, MP-03 rencana sirkulasi dan jaringan air, listrik, drainase. |
| `desain-konstruksi/gambar-teknik/GT-04-Detail-Bangunan-Pendukung.dxf` | Detail bangunan pendukung (denah, tampak, potongan, spesifikasi): B-01 pos jaga + portal, B-02 kantor, B-03 mes anak kandang, B-04 rumah telur, B-05 rumah pakan, B-06 gudang pakan jadi, B-07 rumah kompos, B-08 rumah maggot BSF, B-09 dan B-10 detail 1:20 (pondasi mesin, bak lindi, sekat kompos, biopond, kusen, meja sortir, rak telur, palet, septic tank). |
| `desain-konstruksi/gambar-teknik/GT-01-Kandang-Semi-Umbaran-10x40.dxf` | Gambar teknik AutoCAD kandang 10 x 40 m (satuan cm): denah, pondasi, tampak, potongan, detail pondasi, penulangan, atap, dinding/kawat/tirai, pintu umbaran, pintu, sarang, tenggeran. PDF dengan nama sama untuk dilihat di HP. |
| `desain-konstruksi/gambar-teknik/GT-02-Kawasan-Pagar-Gerbang.dxf` | Rencana tapak 100 x 400 m, tata letak zona, unit kandang + umbaran, detail pagar harmonika + tiang beton, gerbang dan bak celup kendaraan. |
| `desain-konstruksi/gambar-teknik/GT-03-Fasilitas-Peternakan.dxf` | Gudang jagung (gudang tipikal) + tabel semua bangunan, ruang ganti, kandang karantina, lantai jemur, menara tandon + sumur bor, rumah pompa, embung. |
| `desain-konstruksi/RAB-Kawasan-Peternakan-KUB-Semi-Umbaran-Konawe-Selatan.xlsx` | RAB pola AHSP dengan harga dasar perkiraan Konawe Selatan: rekap, harga dasar, analisa, RAB kandang, 11 bangunan pendukung (sesuai GT-03 dan GT-04), pagar & umbaran, utilitas. Total sekitar Rp 5,91 miliar. |
| `animasi-sop/Animasi-SOP-Anak-Kandang-1080p.mp4` | Animasi sinematik "Sehari Bersama Anak Kandang": SOP harian 07.00–16.00 (16 langkah), kamera mengikuti pekerja kandang, durasi 3 menit 6 detik. Setiap langkah SOP kini terlihat jelas di layar: mengisi daftar hadir (kartu "Daftar Hadir" muncul), menggulung tirai kandang dari lorong luar, membuka pintu umbaran sampai ayam keluar, dan mengangkat serta membawa ayam sakit ke karantina. Tampilan realistis ala cuplikan game: pekerja kandang dan ayam memakai model 3D bertekstur foto (Microsoft Rocketbox, lisensi MIT), pohon berdaun lebat dan rumput 3D yang bergoyang tertiup angin (ez-tree, lisensi MIT), langit biru berawan, lantai sekam, sekitar 3.200 ayam yang berjalan dan mematuk, layar penuh tanpa bingkai hitam. Suara: musik country orisinal ditambah kicau burung, celoteh ayam, kokok jago, dan angin. Versi 4K (3840 x 2160, HEVC) dipecah tiga karena batas ukuran file GitHub (100 MB): `Animasi-SOP-Anak-Kandang-4K-bagian-1.mp4` (menit 0:00–1:43), `-bagian-2.mp4` (1:43–2:21), dan `-bagian-3.mp4` (2:21–3:06). File 4K utuh satu bagian (190 MB) dikirim langsung lewat chat. |
| `video-suasana/Suasana-Adeva-Farm-4K.mp4` | Klip suasana 42 detik bergaya video drone sore keemasan: kawasan dari udara, umbaran penuh ayam KUB, anak kandang di tengah ayam, teras sortir telur dengan peti dan pikap, ditutup logo Adeva Farm. Versi terbaru memakai model 3D realistis: tokoh manusia dan ayam berkulit tekstur foto (Microsoft Rocketbox, lisensi MIT), pohon berdaun dan rumpun rumput 3D yang bergoyang tertiup angin (ez-tree, lisensi MIT), serta burung bangau yang terbang. Suara: musik country orisinal ditambah kicau burung, celoteh ayam, kokok jago, dan angin (semua disintesis). Versi lain di folder yang sama: `-1080p` (layar lebar), `-persegi` (1080 x 1080 untuk Instagram), dan `-WhatsApp` (720 x 720, 13 MB, siap dikirim lewat WhatsApp). |
| `animasi-sop/Animasi-SOP-Sinematik-1080p.mp4` | **Versi sinematik terbaru** animasi SOP anak kandang (1080p, 3 menit 6 detik), isi 16 langkah SOP dan 28 adegannya sama dengan versi di atas. Tampilan dibuat mengikuti 10 langkah resep video 3D sinematik: (1) model lebih detail, (2) warna dasar bertekstur, (3) normal map, (4) roughness map, (5) lantai basah dengan pantulan, (6) cahaya hangat mengikuti jam, (7) keramaian bergerak (motor dan pikap di jalan desa, anak kandang lain berjalan), (8) kabut tipis yang menebal dekat tanah di pagi hari, (9) kamera rendah setinggi lutut dan pinggang di beberapa adegan, (10) pascaproses: bloom, fokus kabur, penyesuaian warna, vignette, dan butiran film. Ditambah papan nama bangunan dan huruf Poppins di layar. **Tanpa musik dan tanpa suara** (hanya gambar). File 1080p utuh 89 MB. Ayam di dalam kandang berdiri di atas lantai sekam (ketinggian lantai 0,31 m dari tanah) dan menuruni pintu pop-door ke umbaran. |
| `animasi-sop/Animasi-SOP-Sinematik-WhatsApp.mp4` | Versi sinematik 720p tanpa suara (53 MB) untuk dibagikan lewat WhatsApp. |
| `animasi-sop/Animasi-SOP-Narasi-1080p.mp4` | **Versi dengan narasi** (1080p, 3 menit 6 detik): penjelasan per langkah SOP dalam Bahasa Indonesia, suara sintetis Supertonic 3 (gaya suara pria, OpenRAIL-M). Tanpa musik. Naskah dan skripnya di `animasi-sop/narasi/`, durasi tiap bab di `laporan-durasi.json`. Ubah naskah di `naskah.py` lalu jalankan `buat2.py` untuk membuat ulang suara. |
| `animasi-sop/Animasi-SOP-Sinematik-4K-bagian-1.mp4` … `-bagian-7.mp4` | **Versi sinematik 4K (3840 x 2160)**, tanpa musik dan tanpa suara, 3 menit 6 detik. Dipecah jadi 7 bagian berurutan karena batas ukuran file GitHub 100 MB; tiap bagian utuh dan bisa diputar sendiri. Untuk menyambung jadi satu file (tanpa render ulang, hasilnya identik dengan master): `cd animasi-sop && for i in 1 2 3 4 5 6 7; do echo "file 'Animasi-SOP-Sinematik-4K-bagian-$i.mp4'"; done > daftar.txt && ffmpeg -f concat -safe 0 -i daftar.txt -c copy Animasi-SOP-Sinematik-4K.mp4` |
| `animasi-sop/poster-animasi-sinematik.jpg` | Poster (bingkai judul) versi sinematik. |
| `animasi-sop/mesin/` | Kode sumber mesin render animasi (three.js, dirender tanpa layar dengan Chromium). `bash siapkan.sh` mengunduh ulang aset (model Rocketbox, font, pohon ez-tree) yang tidak disimpan di repositori. `drive.sh` merender 24 potongan secara paralel dan aman diulang bila terhenti, `finish.sh` menggabungkan potongan, memasang audio, dan meng-encode. |
| `animasi-sop/musik-country-orisinal.mp3` | Musik latar instrumental bergaya country, komposisi orisinal (bukan lagu berhak cipta). |
| `desain-konstruksi/3d/` | Gambar render 3D (kawasan, zona servis, unit kandang, potongan, rangka atap) dan file HTML model 3D interaktif. |
| `desain-konstruksi/d5-render/` | Model 3D untuk render di D5 Render (atau Lumion/aplikasi render lain): file `.glb` (disarankan, dicoba dulu) dan cadangan `-OBJ.zip` untuk kawasan 4 ha, satu unit kandang + umbaran, dan unit dengan rangka atap. Satuan meter. Warna masih dasar dan pohon masih sederhana, jadi material dan pohon sebaiknya diganti dengan pustaka D5. Belum diuji langsung di D5. Petunjuk singkat ada di `BACA-DULU.txt`. |

Catatan: angka di RAB dan dashboard adalah perkiraan perencanaan. Harga bahan perlu dicek ulang ke toko bangunan, toko pakan, dan pemasok setempat sebelum dipakai untuk keputusan.

---

## 2. Template situs web (kode program)

Bagian ini bawaan template Cloudflare. Fungsinya membuat isi situs mudah dibaca oleh AI. Anda tidak perlu menyentuhnya.

| Folder / file | Isi |
|---|---|
| `src/worker/` | Program server yang berjalan di Cloudflare Workers. |
| `src/enrichment/` | Pengolah isi situs memakai Workers AI. |
| `src/lib/` | Fungsi bantu: penyimpanan data, contoh isi, dan tipe data. |
| `src/react-app/` | Tampilan halaman web (React). |
| `test/` | Pengujian otomatis. |
| `package.json` | Daftar paket (pustaka program) yang dipakai dan perintah build. |
| `package-lock.json` | Catatan versi persis setiap paket, supaya build selalu sama. Dibuat otomatis oleh npm, jangan diedit tangan. |
| `wrangler.jsonc` | Pengaturan untuk mengunggah situs ke Cloudflare. |
| `tsconfig*.json`, `vite.config.ts`, `vitest.config.ts` | Pengaturan alat build dan pengujian. |
| `worker-configuration.d.ts` | Daftar tipe yang dibuat otomatis oleh wrangler. |
| `README.md`, `AGENTS.md` | Penjelasan template dalam bahasa Inggris. |

### Tentang perubahan `package-lock.json`

Paket `@cloudflare/workers-types` dinaikkan dari versi 4 ke versi 5, karena alat `wrangler` mewajibkan versi 5. Sebelum diganti, perintah `npm install` gagal karena bentrok versi. Perubahan ini tidak memengaruhi dokumen usaha ayam.

### Tentang build Cloudflare yang gagal

Pemeriksaan "Workers Builds" di pull request masih gagal. Build di komputer pengembang berhasil, jadi penyebabnya ada di tahap build atau unggah di server Cloudflare. Lognya hanya bisa dilihat di dashboard Cloudflare (menu Workers > agent-visibility-template > Builds). Kegagalan ini tidak memengaruhi dashboard, PDF, maupun RAB.

---

## Istilah singkat

| Istilah | Arti |
|---|---|
| Repositori (repo) | Folder proyek yang disimpan di GitHub beserta riwayat perubahannya. |
| Commit | Satu catatan perubahan, seperti "simpan" disertai keterangan. |
| Branch | Cabang kerja terpisah, supaya perubahan tidak langsung mengubah versi utama. |
| Pull request (PR) | Usulan untuk menggabungkan branch ke versi utama, bisa diperiksa dulu sebelum disetujui. |
| Build | Proses mengubah kode menjadi situs yang siap dijalankan. |
| Paket / dependensi | Pustaka program buatan orang lain yang dipakai proyek ini. |
