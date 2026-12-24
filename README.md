# MIUX Studio

Aplikasi web untuk membuat konsep konten UGC/outfit dari foto produk.
Upload foto, pilih archetype model dan chaos level, lalu entropy engine
mengambil sampel dari pool look/lokasi/aktivitas dan Gemini menghasilkan
3 konsep lengkap: prompt image, prompt video, caption, hashtag, dan narasi
yang bisa diekspor menjadi video vertikal 9:16.

Stack: React 19 + TypeScript + Vite di client, Vercel serverless functions
di `api/`, entropy engine dan integrasi Gemini di `api/_lib/`.

## BYOK (Bring Your Own Key)

Aplikasi ini tidak menyediakan API key bersama. Setiap pengguna memasukkan
API key Google AI Studio miliknya sendiri lewat menu Pengaturan; key tersimpan
di `localStorage` browser pengguna dan dikirim per request ke serverless
function. Buat key gratis di https://aistudio.google.com/app/apikey.

Jangan pernah menaruh API key di source code atau di variabel `VITE_*` —
semua yang masuk bundle client bisa dibaca siapa pun.

## Menjalankan lokal

```bash
npm install
npm run dev        # Vite dev server (client)
npm run build      # build produksi ke dist/
npm run preview    # pratinjau hasil build
npm run typecheck  # tsc --noEmit
```

Untuk menjalankan serverless functions secara lokal, gunakan Vercel CLI
(`vercel dev`) agar route `api/*` ikut terlayani.

Variabel environment server (opsional, lihat `.env.example`):
`AI_BASE_URL`, `AI_MODEL`, `API_KEY` hanya dibaca di server. `baseUrl`
yang dikirim client dibatasi ke host resmi Google
(`generativelanguage.googleapis.com`); host lain diabaikan.

## Deploy

Deploy ke Vercel dari branch `main`: build command `vite build`, output
`dist/`, functions `api/**/*.ts` (maxDuration 60 detik), rewrites SPA dan
security headers diatur di `vercel.json`.

## Struktur

- `client/src/` — UI React (App, komponen studio, modal API key, exporter)
- `api/ai/` — route serverless (analyze-outfit, regenerate, edit-image,
  analyze-product, generate-audio)
- `api/_lib/` — entropy engine, Gemini service (key pool + rotasi model)
- `shared/` — tipe dan konstanta bersama client-server
