# NOCTRA STORE — Phase 1 (foundation)
## Setup
1. Firebase: enable Google sign-in and Firestore, copy web config into `.env` (see `.env.example`).
2. Deploy rules: `npx firebase-tools deploy --only firestore:rules --project <id>`
3. Put your logo at `public/logo.png`.
4. Add docs in `categories`: `{ name, description, active: true }`.
5. `npm install && npm run dev`
## Cloudflare
Push to GitHub, connect the repo in Workers Builds. Build: `npm run build`, deploy: `npx wrangler deploy`. Set `VITE_*` as **build** variables. Add your domain in Firebase Auth authorized domains.
## Not built yet
Rest of Phase 1 (other public pages, username, photo upload, animations, server session cookies) and Phases 2–7.
Login uses Firebase's default client persistence (IndexedDB), not HttpOnly cookies. Rules and login are untested against a real project.

## Update: Roblox (sebagian Fase 2–3)
- Buat dokumen di `roblox_rates`: `name`, `description`, `eta` (string), `rate`, `fee`, `min`, `max` (number bulat), `active` (boolean).
- Set variable Worker `FIREBASE_PROJECT_ID` di dashboard Cloudflare; lokal: taruh di `.dev.vars`.
- Lokal: `npm run build && npx wrangler dev` di satu terminal, `npm run dev` di terminal lain.
- Deploy ulang `firestore.rules`.
- Jangan aktifkan metode via login sebelum ada proses aman; jangan pernah minta password atau cookie Roblox.

## Order dan pembayaran manual
- Isi secret Worker (lihat `.env.example`). Client email dan private key dari service account Firebase.
- Buat dokumen `payment_methods`: `name`, `instructions` (string), `active` (boolean).
- Deploy ulang `firestore.rules`.
- Admin: ubah `users/{uid}.role` kamu jadi `admin` di Firebase Console, lalu buka `/admin`. Cek mutasi rekening sebelum menyetujui.
- Batas 3 MB baru dicek di browser.
