# Rencana Pengembangan Prompt Video & Diversitas Scene MIUX

Tanggal: 2026-12-26. Status: diimplementasikan (PR prompt video diversitas).

## Keputusan Tzep (mengikat, menggantikan usulan §2/§3/§8)

- Video baku **10 detik, 4 beat** untuk semua chaos.
- Foto disesuaikan bebas, syaratnya **produk selalu terlihat jelas** dan foto
  **tidak memulai aksi tujuan video** (mis. video menuju fix hair, foto jangan
  sudah fix hair). Foto adalah momen pendamping berkorelasi sebelum aksi
  tujuan; video yang mengantar ke aksi tujuan itu. Bukan frame kunci beat 2 persis.
- Spot antar-scene **boleh beda asal berdekatan dan terkorelasi** dalam area sama.
- Bukan mengubah prompt sistem; bukan CI/lint (#8 adalah dokumentasi ini).
Batasan Tzep: bukan mengubah prompt sistem; scene video lebih aktif dalam 8–10 detik,
tetap fokus produk, stylish, edgy, candid; 5 foto scene tidak terlalu sama aksi,
titik lokasi, dan kameranya; foto dan prompt video harus sesuai; pool diperbanyak.

## 1. Audit struktur sekarang (bukti kode)

Kode dibaca: `api/_lib/geminiService.ts`, `api/_lib/entropyEngine.ts`
(checkout miux-faceless, main pasca PR #8 + perubahan PR #9 yang kini merged).

### Akar video satu adegan statis

- `video_logic` per scene hanya satu string `subject_movement`, satu
  `camera_motion`, satu `micro_story`. Tidak ada schema beat, timestamp,
  urutan aksi, atau perubahan shot di dalam scene.
- `VIDEO_TRAINING_RULES` memerintahkan "One continuous, fluid sequence per
  shot (4-5 seconds realistic temporal pacing)" dan assembler prompt final
  mengulang "Pacing: Organic 4-5 second realistic temporal dynamics".
  Generator eksternal Tzep berjalan 8–10 detik, jadi separuh durasi tidak
  punya instruksi: model video mengisi dengan gerakan lambat berulang.
- Kamera satu gerakan untuk seluruh scene; tidak ada motivasi per beat
  (masuk frame, reveal produk, detail, reaksi, penutup).

### Akar 5 foto terlalu sama

- Entropy diundi **satu set per konsep**, bukan per scene:
  `sampleConceptEntropy()` menghasilkan satu look/framing, satu lokasi,
  satu aktivitas, satu camera angle, satu set imperfection, satu artefak
  video untuk seluruh konsep.
- Prompt ke Gemini mengunci itu ke semua scene: "All scenes in Concept N
  MUST strictly follow KONSEP N VISUAL LOCK (Location N, Activity N, Camera
  Angle N)" dan "location and visual vibe must remain consistent across its
  scenes". Variasi antar-scene sepenuhnya karangan bebas Gemini tanpa schema
  dan tanpa validasi, jadi Gemini mengulang aksi/titik/kamera yang sama.
- `visual_logic` tidak punya field titik-di-dalam-lokasi (spot), shot size,
  komposisi, atau posisi subjek dalam frame. Yang bisa berbeda hanya teks
  bebas `action_pose` dan `camera_angle`.
- Anti-repeat `recentPicks` hanya bekerja antar-konsep pada undian lock,
  bukan antar-scene di dalam konsep.

### Akar foto dan video bisa tidak sesuai

- `assembleImagePrompt` dan `assembleVideoPrompt` merakit dua teks terpisah
  dari `visual_logic` dan `video_logic` yang ditulis Gemini sendiri-sendiri.
  Satu-satunya pewarisan: `video_logic.subject_desc` fallback ke
  `visual_logic.subject_desc` bila kosong. Aksi, lokasi, kamera, lighting
  foto tidak diwariskan ke video secara deterministik; kesesuaian bergantung
  Gemini konsisten menulis dua kolom.
- Tidak ada konsep frame kunci: foto tidak dinyatakan sebagai frame awal/
  tengah video, jadi generator video tidak tahu foto hasil generate adalah
  titik berangkat gerakannya.

### Ukuran pool sekarang (perkiraan entri)

| Pool | Sekarang |
|---|---|
| Aktivitas manusia wearable + universal | ±81 |
| Aktivitas tangan wearable/packaging/universal | ±100 |
| Lokasi manusia | ±54 |
| Lokasi tangan | ±17 |
| Camera angle manusia / Faceless | 33 / 21 |
| Gerakan kamera amateur / cinematic | 32 / 12 |
| Imperfection manusia / tangan | 77 / 24 |
| Lighting | 22 |
| Artefak video | 26 |
| Look per archetype | ±20–27 |

Pool ini cukup untuk lock per konsep, tidak cukup untuk undian per scene
5 scene × 3 konsep tanpa pengulangan terasa, dan tidak ada pool khusus
beat aksi, spot, shot size, komposisi, atau transisi dalam scene.

## 2. Rancangan scene sebagai micro-sequence 8–10 detik

Satu scene = satu klip 8–10 detik berisi 3–4 beat aksi berurutan dengan
timestamp relatif. Bukan empat adegan terpisah: satu ruang, satu subjek,
gerakan menyambung, produk hero di setiap beat.

### Pola beat baku

| Beat | Waktu (10 dtk) | Fungsi | Contoh isi |
|---|---|---|---|
| 1 Hook masuk | 0,0–2,0 | Subjek/produk masuk frame atau gerakan pembuka yang menghentikan scroll | melangkah masuk dari sisi frame, hoodie berkibar, kamera handheld mundur |
| 2 Reveal produk | 2,0–4,5 | Produk jadi pusat: sentuh, tarik hem, putar bahu 3/4, zip dibuka-ditutup | tangan menyapu logo, kain ditarik menunjukkan drape |
| 3 Detail / tekstur | 4,5–7,0 | Kamera mendekat atau subjek mendekat: jahitan, sablon, jatuhnya kain saat bergerak | push-in ke dada, lalu tilt mengikuti hem saat berbalik sebagian |
| 4 Penutup candid | 7,0–10,0 | Pose akhir tidak sempurna, reaksi, atau loop ke beat 1 | tertawa menoleh, duduk di trotoar, freeze candid flash |

Varian 8 detik: beat dipadatkan 0–1,5 / 1,5–3,5 / 3,5–6 / 6–8.
Chaos mengatur jumlah dan liarnya beat: chaos 1–2 = 3 beat tenang,
chaos 3 = 4 beat baku, chaos 4–5 = 4 beat + satu interupsi candid
(angin, teman lewat, flash, hampir tersandung lalu ketawa) yang tetap
mengembalikan fokus ke produk dalam 1 detik.

### Aturan aktif tapi fokus produk

- Setiap beat wajib menyebut keadaan produk: posisi, bagian yang terlihat,
  gerakan kain. Beat tanpa produk dilarang validator.
- Satu gerakan besar per beat (jalan, putar 3/4, duduk, naik tangga),
  ditambah satu gerakan kecil produk (sentuh logo, tarik hem, kibas kain).
  Dua gerakan besar bersamaan = risiko morphing.
- Kamera bergerak bermotivasi mengikuti beat: mundur saat subjek masuk,
  push-in saat reveal, tilt/pan pendek saat detail, diam handheld saat
  penutup. Maksimal satu perubahan arah kamera per beat, tanpa whip
  kecuali chaos 5.
- Perspective lock lama dipertahankan: frontal/3/4 dalam busur 35°,
  tanpa putaran 180°/360°, tanpa sisi produk yang tidak ada referensinya.
  Faceless lock neck-down berlaku di semua beat, kamera chest/waist-level.
- Stylish edgy candid dijaga lewat pilihan beat dan imperfection yang
  sudah ada (flash keras, dutch angle ringan, motion blur sebagian),
  bukan lewat gerakan akrobatik.

### Format prompt video final (assembler, bukan prompt sistem)

```
DURATION: 10 seconds, one continuous shot, no cuts.
KEYFRAME: The provided photo is the exact frame at 2.0s (beat 2).
CONTINUITY LOCK: same model, outfit, product, location spot, lighting,
camera height and side as the keyframe. Only the actions below change.
BEAT 1 (0.0-2.0s): <aksi masuk> Camera: <gerakan>. Product: <keadaan>.
BEAT 2 (2.0-4.5s): <reveal, sama persis dengan foto> Camera: ...
BEAT 3 (4.5-7.0s): <detail> Camera: ...
BEAT 4 (7.0-10.0s): <penutup candid> Camera: ...
<locks lama: perspective, faceless, negative>
```

Timestamp relatif, bukan absolut kaku: generator yang mengabaikan angka
tetap membaca urutan beat-nya.

## 3. Konsistensi foto–video: foto adalah frame kunci

- Setiap scene punya satu `ScenePlan` deterministik hasil undian pool
  (lihat §5). Foto dan video sama-sama dirakit dari ScenePlan yang sama,
  bukan dua teks bebas Gemini.
- Foto = frame kunci pada beat 2 (reveal), karena di situ produk paling
  jelas dan pose paling stabil untuk i2i. Alternatif beat 1 bila konsep
  hook-nya lebih kuat; pilihan ini keputusan Tzep (§8).
- Prompt foto menyebut aksi, spot, shot size, kamera, lighting dari
  ScenePlan beat kunci. Prompt video mewarisi field yang sama persis
  sebagai CONTINUITY LOCK, lalu menambahkan beat sebelum dan sesudahnya.
- Gemini tetap menulis copy, narasi, deskripsi scene, dan mengisi detail
  visual di dalam kerangka ScenePlan; assembler menimpa/mengunci field
  struktural (aksi beat, spot, shot, kamera) dari pool. Ini perubahan
  schema dan assembler, bukan prompt sistem.
- Validator kesesuaian: token aksi/spot/shot di prompt foto harus muncul
  di beat kunci prompt video; bila Gemini mengubahnya, assembler
  mengembalikan versi pool.

## 4. Diversifikasi 5 scene: matriks, bukan harapan

Setiap konsep tetap satu lokasi dan satu look (identitas konsep), tetapi
lima scene diundi berbeda pada lima sumbu:

| Sumbu | Aturan 5 scene |
|---|---|
| Keluarga aksi | 5 berbeda (masuk/jalan, reveal sentuh, duduk/bersandar, interaksi properti, penutup reaksi) |
| Titik lokasi (spot) | 5 spot berbeda di dalam lokasi yang sama (pintu, tangga, jendela, meja, trotoar depan) |
| Shot size | Kuota: 1 wide/full, 2 medium, 1 medium close, 1 detail close |
| Kamera | Tinggi dan sisi bergantian; tidak ada dua scene berurutan sama; maksimal 1 eye-level statis |
| Komposisi | Subjek kiri/tengah/kanan bergantian, foreground prop berbeda |

- Sampling tanpa pengembalian (without replacement) per sumbu di dalam
  konsep; antar-konsep `recentPicks` diperluas ke sumbu scene sehingga
  15 scene satu request tidak mengulang tuple aksi+spot+shot.
- Urutan scene mengikuti busur: hook wide → reveal medium → detail close
  → candid medium → penutup. Shot size tidak acak murni, diacak di dalam
  kuota busur supaya tetap terasa disutradarai.
- Validator diversitas pasca-rakit: hitung unik per sumbu; bila ada sumbu
  < 4 unik dari 5, undi ulang scene yang bertabrakan (maks 3 kali, pola
  sama seperti validateAndResample P1). Skor diversitas dicatat untuk QC.
- Regenerate satu konsep memakai matriks yang sama dengan seed berbeda,
  anti-repeat terhadap konsep yang diganti.

### Simulasi diversitas (model desain, bukan hasil generate)

Monte Carlo 20.000 konsep, 5 scene:

| Metrik | Sekarang (1 lock/konsep) | Rencana (undi per scene tanpa pengembalian) |
|---|---|---|
| Unik aksi per 5 scene | 1 | 5 |
| Unik spot per 5 scene | 1 (tidak ada sumbu spot) | 5 |
| Unik shot size per 5 scene | 1 | 5 (kuota busur) |
| Pasangan scene identik (aksi+spot+shot) | 100% berbagi lock | 0% |
| Kombinasi urutan aksi 5 dari pool 60 | — | 655.381.440 |
| Kombinasi urutan spot 5 dari pool 40 | — | 78.960.960 |

Angka sekarang adalah konsekuensi desain lock per konsep; variasi teks
bebas Gemini di atasnya tidak terukur dan itulah keluhan Tzep. Angka
rencana adalah jaminan sampling, sebelum validator.

## 5. Pool baru yang dibutuhkan

Target tambahan ±620 entri ter-tag. Semua entri membawa tag:
`archetypes` (termasuk faceless-safe, hijab-safe, hands-only),
`chaosMin/chaosMax`, `wearable` (produk dipakai/dipegang),
`locationTypes` (indoor/outdoor/transit/street/home), `shotSizes`
yang cocok, `productFocus` (bagian produk yang ditonjolkan).

| Kategori baru | Target | Contoh entri |
|---|---|---|
| Beat masuk (hook) | 60 | "steps into frame from the left mid-stride, hem swinging"; "pushes minimarket door open toward camera, flash pops" |
| Beat reveal produk | 70 | "both hands pull hem down then release, fabric snaps back"; "unzips halfway, inner layer flashes, zips back" |
| Beat detail/tekstur | 50 | "fingertips trace chest print edge while walking"; "sleeve cuff tugged over knuckles, seam in macro" |
| Beat penutup candid | 60 | "drops onto curb laughing, product still centered"; "leans into lens too close, flash blowout, grins" |
| Rantai aksi siap pakai (chain 3–4 beat) | 40 | masuk minimarket → reveal di lorong → detail di depan kulkas minuman → keluar pintu ketawa |
| Spot di dalam lokasi | 120 | per tipe lokasi 12–20 spot: angkringan (bangku ujung, depan gerobak, trotoar, parkiran motor, bawah lampu jalan) |
| Shot size & komposisi | 40 | "medium close, subject right third, foreground bottle blur"; "low wide, subject left, leading line of shelves" |
| Gerakan kamera bermotivasi per beat | 60 | "retreats two steps as she enters, handheld bob"; "push-in on logo then hold, micro-shake only" |
| Interaksi properti candid | 50 | "holds iced tea against chest print, condensation on fabric edge"; "tosses tote over shoulder, strap crosses logo then clears" |
| Gerakan kain/fabric physics | 30 | "hem lifts in scooter wind then settles"; "hood bounces once per step" |
| Interupsi candid chaos 4–5 | 40 | "friend's hand enters frame stealing fries, she swats laughing, product recentered" |
| **Total** | **±620** | |

Pool lama tetap dipakai: lokasi, look, imperfection, lighting, artefak.
Aktivitas lama (±81) dipetakan ulang menjadi beat reveal/penutup dan
diberi tag keluarga aksi; tidak dibuang.

Tagging kompatibilitas wajib sejak entri ditulis:
- Faceless: beat tanpa wajah/rambut/ekspresi, kamera chest/waist,
  aksi torso/tangan/kain saja (pola filter PR #9 diperluas ke pool baru).
- Hijab: tanpa aksi rambut/leher terbuka, reveal produk tidak membuka
  layer modest, spot dan properti aman.
- Hands-only: beat tangan+produk, tanpa tubuh penuh.
- Chaos: beat tenang chaos 1–2, interupsi hanya 4–5, gerakan besar
  berisiko morphing (lompat, spin sebagian) hanya chaos 5 dengan
  negative lock tambahan.

## 6. Perubahan kode (non-system-prompt)

1. `entropyEngine.ts`: tipe `ScenePlan` dan `BeatPlan`; pool baru §5;
   `sampleSceneMatrix(conceptLock, sceneCount, chaos, recentPicks)`
   mengundi matriks §4 tanpa pengembalian + kuota shot busur;
   `diversityScore(scenes)` dan validator tabrakan sumbu.
2. `geminiService.ts`: schema `video_logic` berubah dari string bebas
   menjadi `beats[]` (waktu, aksi, kamera, keadaan produk) yang diisi
   Gemini di dalam kerangka ScenePlan; `visual_logic` menambah
   `spot`, `shot_size`, `composition`. Ini schema output, bukan prompt
   sistem; instruksi peran/copy tidak berubah.
3. Assembler: `assembleVideoPrompt` menulis format §2 (durasi, keyframe,
   continuity lock, beat bertimestamp); `assembleImagePrompt` menulis
   beat kunci yang sama. Guard lama (frontal, Faceless, hashtag,
   anti-timeout, label strategi) tidak disentuh.
4. `processConcept`: menerima ScenePlan per scene, validator kesesuaian
   foto–video dan diversitas, resample scene bertabrakan maks 3 kali.
5. Regenerate: jalur yang sama, seed baru, anti-repeat lawan konsep lama.
6. UI: tidak berubah wajib; opsional label kecil per scene
   (spot · shot) dari ScenePlan agar user melihat variasinya.

## 7. Tahapan PR dan risiko

| PR | Isi | Bukti lolos |
|---|---|---|
| A | ScenePlan + matriks diversitas + validator, pool spot/shot/komposisi (±160 entri), foto per scene berbeda | Simulasi 20.000 konsep: unik 5/5 per sumbu, konflik lama tidak naik |
| B | Beat schema + assembler micro-sequence + continuity/keyframe lock, pool beat (±240 entri) | Prompt contoh 3 archetype; validator foto=beat kunci 100% |
| C | Pool chain/interaksi/interupsi (±130 entri) + pemetaan ulang aktivitas lama + tag faceless/hijab audit | Simulasi kebocoran Faceless tetap 0; konflik chaos 3 ≤1,13% |
| D | Regenerate setara + label scene UI + QC produksi generate 3 archetype | Generate live: 15 scene unik tuple, prompt video 4 beat semua |

Risiko:
- Generator video mengabaikan timestamp: mitigasi urutan beat tetap
  terbaca sebagai urutan aksi; timestamp relatif dan pendek.
- Terlalu aktif = morphing produk: satu gerakan besar per beat,
  produk disebut tiap beat, negative lock lama dipertahankan.
- Prompt makin panjang: assembler memangkas deskripsi bebas Gemini,
  field struktural ringkas; pantau timeout PR #6 (budget 50 dtk).
- Schema beats menaikkan beban output Gemini: 15 scene × 4 beat;
  mitigasi beat sebagai string pendek terstruktur, bukan objek dalam.
- Pool baru menggeser konflik: simulasi P1 dijalankan ulang tiap PR,
  gerbang konflik chaos 3 tidak boleh naik dari 1,13%.

## 8. Keputusan Tzep

1. Durasi baku prompt video: 10 detik (4 beat) atau 8 detik?
2. Foto sebagai frame kunci beat 2 reveal, atau beat 1 hook?
3. Lokasi konsep tetap satu dengan 5 spot berbeda (usulan), atau scene
   boleh pindah lokasi berdekatan dalam satu konsep?
4. Chaos 1–2 tetap 3 beat tenang, atau semua chaos 4 beat?
5. Pool ±620 entri sekali jalan per PR di atas, atau batch lebih kecil?

## 9. Kontinuitas per scene (keputusan Tzep, 2026-12-27)

Glitch yang ditemukan Tzep: lokasi loncat, barang dan aksesori muncul
tiba-tiba di tengah video. Akar: beat "enter" memindahkan karakter,
prop hanya disebut di prompt video (tidak ada di foto), chain dan
interupsi menambah aksi/elemen baru, spot foto berbeda dari spot video.

Aturan baru, hanya per scene (bukan per konsep):

- Satu scene = satu spot tetap dari frame pertama sampai akhir;
  spot foto pendamping = spot video scene itu.
- Beda scene lokasi tetap berbeda, berdekatan dan terkorelasi satu area.
- Prop dan aksesori hanya yang sudah ada sejak foto pendamping
  (aksesori terkunci di CHARACTER LOCK); tidak ada barang, orang, atau
  hewan yang muncul tiba-tiba. Pool prop dan interupsi dihapus.
- 4 beat adalah tahapan satu gerakan yang sama diteruskan di tempat
  (mulai di spot -> reveal produk -> detail -> aksi target), bukan
  empat aksi berbeda atau pindah lokasi. Pool enter diganti pool
  mulai-di-spot; target dan kamera disaring in-place.
- Validator kontinuitas menolak wording relokasi, elemen/prop baru,
  dan kamera yang mengungkap lokasi baru, di plan maupun prompt final.

## 10. Kategori produk + pool berlabel (keputusan Tzep, 2026-12-27)

Audit 10 produk (jeans, celana lace, outer kimono, rok, celana beige,
hoodie, 3 jaket, jaket screenshot) menemukan 8 pola: template atasan
bocor ke bawahan/outer, tangga shot tetap memotong hem, judul/lokasi/
spot tiga sumber kebenaran, trait tidak praktis, lompat semua chaos,
ekspresi hilang, watermark/detail desain tidak konsisten,
profil/twist/pantulan/duduk-vs-berdiri.

Alur baru: analyze dulu, undi kemudian.

1. Gemini membaca fakta garment saja (checklist): kategori
   (top/hoodie/jacket/outer/bottom/skirt/dress), desain depan/belakang
   teks persis, motif, label, watermark, screenshot.
2. Sistem mengundi look/lokasi/aktivitas/spot/shot/target hanya dari
   pool berlabel yang cocok kategori + karakter + chaos
   (`CATEGORY_POOLS`, `categoryTextOk`, `lookOkForCategory`).
   Bawahan/rok/dress wajib kaki+hem utuh; faceless wajib neck-down;
   lompat hanya chaos >=4 dan bukan rok/dress/jaket/outer;
   detail-close ke detail kategori (lace/rhinestone/hem, motif outer,
   gesper jaket, tali hoodie).
3. Spot adalah satu sumber kebenaran lokasi: judul/strategi hanya
   boleh menyebut area/sub-lokasi yang ada di daftar spot plan.
4. Ekspresi kolom wajib (`Expression:`) di lock scene depan;
   watermark + UI screenshot selalu dikecualikan eksplisit di prompt.
5. Validator plan + prompt final menolak residu kategori lain.

Yang dipertahankan: design lock teks persis depan/belakang,
kontinuitas per scene, kuota 3 depan/2 belakang tanpa turn-reveal,
identitas subjek archetype, beat 2 kelanjutan gerakan, strategi
dari plan.
