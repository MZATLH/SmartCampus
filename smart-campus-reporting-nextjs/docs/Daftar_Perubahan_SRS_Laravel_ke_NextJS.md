# Daftar Perubahan Laporan SRS & UML (Migrasi Laravel ke Next.js)

Dokumen ini merangkum seluruh perubahan yang diterapkan pada laporan **SRS & UML Smart Campus Reporting (Kelompok 2)** agar selaras sepenuhnya dengan implementasi aplikasi web aktual berbasis **Next.js 15 (App Router) + Vercel Cloud + Supabase Cloud**.

- **Dokumen Sumber:** `SMART_CAMPUS_REPORTING_KELOMPOK_2.pdf` (181 halaman)
- **Dokumen Hasil Revisi:** `docs/SRS_UML_Smart_Campus_Reporting_NextJS.pdf` (181 halaman — nomor halaman keseluruhan dan awal bab P12 BPMN tetap konsisten di halaman 166)

---

## 1. Ringkasan Perubahan Arsitektur & Teknologi

| Aspek | Sebelum (Dokumen SRS Lama) | Sesudah (Implementasi Aktual Next.js) |
| :--- | :--- | :--- |
| **Framework & UI** | Laravel (Blade Templates, Vite, Tailwind CSS) | **Next.js 15 (App Router)**, **React 19** (Server & Client Components), Tailwind CSS, Chart.js |
| **Runtime Aplikasi** | VPS/VM Linux dengan Nginx + PHP-FPM (PHP 8.x) + Laravel Queue Worker (`php artisan`) | **Vercel Cloud Platform** (Region `sin1` – Singapura): Vercel Edge Network (CDN & Edge Runtime) + Vercel Serverless Functions (Node.js) + Vercel Cron |
| **Autentikasi & Otorisasi** | Laravel Auth, Session Cookie, Middleware Laravel | JWT pada cookie `HttpOnly` bernama `scr_session` (HS256 via `jose`), hashing `bcryptjs`, proteksi rute & peran di `middleware.js` (Edge Runtime), deduplikasi `React.cache()` di `lib/auth.js` |
| **Akses Basis Data** | Laravel Eloquent ORM + koneksi langsung PostgreSQL TCP Port 5432 (`database/migrations`) | Klien *server-only* **`@supabase/supabase-js`** (`lib/supabase.js` & `lib/data.js`) melalui **HTTPS + TLS (Port 443)** ke **Supabase PostgREST API** & **Storage API** dengan *Service Role Key* dan RLS aktif (`supabase/schema.sql`, `scripts/seed.mjs`) |
| **Hosting Basis Data & Berkas** | PostgreSQL pada Supabase Cloud (tanpa rincian region & storage bucket) | **Supabase Cloud (Region `ap-southeast-1` – Singapura)**: PostgreSQL terkelola + Supabase Storage (bucket privat `report-photos` disajikan via `/api/photo/[id]`) |
| **Notifikasi & Tugas Terjadwal** | Laravel Queue Worker (`jobs` / `php artisan queue:work`) | Notifikasi *in-app* tabel `notifications` (polling 30 detik via `/api/notifications/poll`), email opsional via **Resend API**, serta *retry* otomatis (hingga 3×) oleh **Vercel Cron** (`GET /api/cron/run` di `vercel.json`) |
| **Deteksi Duplikasi Laporan** | Belum terdokumentasi di P11 | Deteksi semantik berbasis AI melalui **Google Gemini API** (`lib/gemini.js`) disertai `idempotency_key` dan *rate limit* 5 laporan/jam (`lib/reports.js`) |
| **Optimasi Performa & Latensi** | Tidak terdokumentasi | Penjajaran region `sin1` ↔ `ap-southeast-1`, `React.cache()`, `unstable_cache` (tag `master-data` + `revalidateTag`), paralelisasi kueri (`Promise.all`), indeks basis data (`supabase/schema.sql`), dan `loading.js` |

---

## 2. Daftar Rinci Perubahan per Halaman

### A. Halaman 4 — Deskripsi Umum (*Platform dan Lingkungan Operasi*)

| Item | Keterangan |
| :--- | :--- |
| **Lokasi** | Halaman 4, poin pertama (`Platform dan Lingkungan Operasi`) |
| **Sebelum** | *"Sistem dibangun sebagai aplikasi berbasis web (modular monolith menggunakan Laravel, Nginx, dan basis data PostgreSQL pada Supabase Cloud) yang dapat diakses melalui peramban web (web browser) pada perangkat desktop maupun smartphone."* |
| **Sesudah** | *"Sistem dibangun sebagai aplikasi berbasis web (modular monolith menggunakan Next.js 15 di Vercel Cloud sin1, serta PostgreSQL & Storage di Supabase Cloud ap-southeast-1) yang dapat diakses lewat web browser pada perangkat desktop maupun smartphone."* |
| **Alasan** | Menyesuaikan deskripsi platform operasi utama dengan *stack* aktual (Next.js 15, Vercel `sin1`, Supabase `ap-southeast-1`). |

---

### B. Halaman 155 — P10 Component Diagram (*7. Traceability & Validasi*)

| Item | Keterangan |
| :--- | :--- |
| **Lokasi** | Halaman 155, tabel `7. Traceability & Validasi`, baris ke-4 kolom `Pemeriksaan` |
| **Sebelum** | `"Aturan Loan pada State Machine P9 ditangani Loan Service"` |
| **Sesudah** | `"Aturan Laporan pada State Machine P9 ditangani Report Service"` |
| **Alasan** | Memperbaiki kesalahan salin-tempel (*template typo*) dari domain perpustakaan (`Loan` / `Loan Service`) yang sebelumnya tertinggal di dokumen SRS. |

---

### C. Halaman 157–158 — P11 UML Deployment Diagram (*1. Audit Artefak*)

Seluruh 9 komponen dari P10 tetap dipertahankan, namun kolom ke-3 diubah dari **`Teknologi & Implementasi (Laravel)`** menjadi **`Teknologi & Implementasi Aktual (Next.js)`**:

| Komponen P10 | Sebelum (Laravel) | Sesudah (Next.js Aktual) |
| :--- | :--- | :--- |
| **Web Application** | Blade Templates, Vite, Tailwind CSS (`resources/views/`, `public/build`) disajikan Nginx | React Server Components & Client Components pada **Next.js 15 (App Router)**, React 19, Tailwind CSS (`app/`, `components/`), aset `.next/static` via Vercel Edge CDN, dilengkapi `loading.js` |
| **Authentication Service** | Laravel Auth, Session Cookie, Middleware Laravel | JWT cookie `HttpOnly` `scr_session` (HS256 via `jose`), `bcryptjs`, `lib/auth.js`, `app/actions/auth.js`, proteksi rute & peran di `middleware.js` (Edge Runtime), deduplikasi `React.cache()` |
| **Account Management Service** | Laravel Controller & Service (`app/Http/Controllers/`, `app/Services/`), artifact `smart-campus-reporting-laravel` | Next.js Server Actions (`app/actions/admin.js`), kueri `lib/data.js`, validasi keunikan `username`/`email`, hashing `bcryptjs` (12 rounds), artifact `smart-campus-reporting-nextjs` |
| **Report Service** | Laravel Controller/Service, penyimpanan foto lokal/storage | Modul *server-only* `lib/reports.js`, `lib/data.js`, Server Actions `app/actions/reports.js` & `app/actions/sarpras.js`; *state machine* (`pending → diproses → selesai → closed`, `digabung`), cek duplikasi AI (**Google Gemini API** via `lib/gemini.js`), `idempotency_key`, *rate limit*, foto privat Supabase Storage via `/api/photo/[id]` |
| **Notification Service** | Laravel Notification & Queue Worker (`php artisan queue:work`) | `lib/notifications.js` (tabel `notifications` + polling `GET /api/notifications/poll`), email opsional **Resend API**, *retry* hingga 3× terjadwal lewat **Vercel Cron Job** (`GET /api/cron/run` pada `vercel.json`) |
| **Feedback Service** | Laravel Controller/Service | `submitFeedback()` di `lib/reports.js` via Server Action `feedbackAction` (`app/actions/reports.js`); validasi rating 1–5 dan otomatis menutup laporan ke status `closed` |
| **Statistics Service** | Laravel Query/Controller + Chart.js via Vite | Agregasi paralel (`Promise.all`) di `lib/statistics.js` untuk Dashboard Superadmin (`app/(dashboard)/superadmin/page.js`) + visualisasi klien **Chart.js** (`components/Chart.jsx`, dibundel di `.next/static`) |
| **Master Data Service** | Laravel CRUD Controller | Server Actions CRUD di `app/actions/admin.js` (cek keterikatan laporan sebelum hapus) + pembacaan ter-*cache* via `unstable_cache` (tag `master-data`, invalidasi `revalidateTag`) di `lib/data.js` |
| **Data Access Component** | Laravel Eloquent ORM + PDO PostgreSQL (`database/migrations`) | Klien *server-only* `@supabase/supabase-js` (`lib/supabase.js`) & `lib/data.js` melalui **Supabase PostgREST HTTPS API** dan **Supabase Storage API** dengan *Service Role Key* dan skema `supabase/schema.sql` |

---

### D. Halaman 159 — P11 (*2. Identifikasi Node dan Execution Environment*)

| Perubahan | Sebelum | Sesudah |
| :--- | :--- | :--- |
| **Node 4 (Application Tier)** | `Application Server (VPS / Cloud VM)` — Nginx, PHP-FPM (PHP 8.x), Laravel Queue Worker | **`Vercel Cloud Platform (Region sin1 – Singapura)`** — Vercel Edge Network (CDN & Edge Runtime) dan Vercel Serverless Functions (Node.js, Next.js 15 App Router, Vercel Cron) |
| **Node 5 (Database Tier)** | `Database Server (Supabase Cloud)` — PostgreSQL | **`Supabase Cloud (Region ap-southeast-1 – Singapura)`** — PostgreSQL (terkelola) + PostgREST API dan Supabase Storage (bucket privat `report-photos`) dengan RLS aktif |
| **Node 6 (Baru — External Services)** | *(Belum ada)* | **`External API Services (Google Gemini & Resend)`** — Managed Cloud HTTPS REST API untuk deteksi duplikasi berbasis AI (`lib/gemini.js`) dan notifikasi email opsional (`lib/notifications.js`) |
| **Node 1–3 (Client Tier)** | Pelapor Device, Petugas Sarpras PC, Superadmin PC (`Web Browser`) | Dipertahankan, deskripsi Superadmin diperkaya dengan audit cek duplikasi AI |

---

### E. Halaman 160 — P11 (*3. Identifikasi Artifact dan Mapping P10 → P11*)

| Sebelum (Laravel) | Sesudah (Next.js Aktual) | Deployment Target Baru |
| :--- | :--- | :--- |
| `smart-campus-reporting-laravel` (`app/`, `routes/`, `resources/views/`) | **`smart-campus-reporting-nextjs`** (`app/`, `app/actions/`, `app/api/`, `lib/`, `components/`) | Vercel Cloud Platform → Vercel Serverless Functions (Node.js) |
| `public/build` (hasil build Vite: CSS/JS) | **`.next/static`** (bundel React JS, Chart.js, Tailwind CSS) | Vercel Cloud Platform → Vercel Edge Network (CDN) |
| *(Tidak terpisah)* | **`middleware.js`** (verifikasi JWT `scr_session` via `jose` & proteksi rute peran) | Vercel Cloud Platform → Vercel Edge Runtime |
| `database/migrations` (skema tabel via `php artisan migrate`) | **`supabase/schema.sql` & `scripts/seed.mjs`** (skema, indeks performa, trigger, RPC `next_ticket_no()`, RLS, bucket `report-photos`, seeding via `npm run seed`) | Supabase Cloud → PostgreSQL & Storage |
| `.env` (file konfigurasi Laravel) | **`vercel.json` & Environment Variables** (`.env.local` / Vercel Env: region `sin1`, Cron `/api/cron/run`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SECRET`, `CRON_SECRET`, `GEMINI_API_KEY`, `RESEND_API_KEY`) | Vercel Cloud Platform → Serverless Functions & Vercel Cron |

---

### F. Halaman 161 — P11 (*4. Communication Path dan Protokol*)

| Perubahan | Sebelum | Sesudah |
| :--- | :--- | :--- |
| **Node Tujuan Client Tier** | `Application Server` (sebelumnya terdapat typo `"Application Serve"`) | **`Vercel Cloud Platform`** (HTTPS Port 443, TLS; data mencakup halaman RSC/HTML, polling `/api/notifications/poll`, foto bukti `/api/photo/[id]`, dan audit cek AI) |
| **Jalur Aplikasi → Database** | `Application Server → Database Server`: PostgreSQL Protocol over TLS (TCP Port 5432) | **`Vercel Cloud Platform (Serverless Functions) → Supabase Cloud (PostgreSQL & Storage)`**: **HTTPS + TLS (Port 443)** via `@supabase/supabase-js` menuju PostgREST API & Storage API (autentikasi *Service Role Key*) untuk CRUD, RPC `next_ticket_no`, serta unggah/unduh objek bucket `report-photos` |
| **Jalur Baru: Aplikasi → External Services** | *(Belum ada)* | **`Vercel Cloud Platform (Serverless Functions) → External API Services (Google Gemini & Resend)`**: HTTPS + TLS (Port 443, REST/JSON) untuk analisis duplikasi AI dan pengiriman email opsional |

---

### G. Halaman 162 — P11 (*5. Gambar UML Deployment Diagram*)

- **Sebelum:** Diagram UML Deployment lama (di halaman 162, didahului **1 halaman kosong** pada halaman 161) menampilkan `Application Server` berisi `Nginx`, `PHP-FPM`, `Laravel Queue Worker`, `smart-campus-reporting-laravel`, `public/build`, dan jalur TCP 5432 ke PostgreSQL.
- **Sesudah:**
  - Halaman kosong dihilangkan dan judul **`5. Gambar UML Deployment Diagram`** diletakkan satu halaman utuh bersama diagram baru.
  - Diagram UML Deployment digambar ulang sepenuhnya dengan gaya visual konsisten (palet hijau/persik UML yang sama) menampilkan 4 tier:
    1. **Client Tier:** Pelapor Device, Petugas Sarpras PC, Superadmin PC (`«executionEnvironment» Web Browser`)
    2. **Application Tier:** `Vercel Cloud Platform (region sin1 – Singapura)` berisi `Vercel Edge Network (CDN / Edge Runtime)` (`.next/static`, `middleware.js`) dan `Vercel Serverless Functions (Node.js · Next.js 15 App Router)` (`smart-campus-reporting-nextjs`, `Server Components (app/)`, `Environment Variables`, `vercel.json`)
    3. **Database Tier:** `Supabase Cloud (ap-southeast-1 – Singapura)` berisi `PostgreSQL (terkelola) + PostgREST API` (`supabase/schema.sql`) dan `Supabase Storage` (bucket privat `report-photos`)
    4. **External Services:** `Google Gemini API` dan `Resend Email API`

---

### H. Halaman 163–164 — P11 (*6. Traceability dan Validasi*)

Seluruh 10 kebutuhan fungsional (**FR-01 s.d. FR-10**) tetap tervalidasi (`Ya`), dengan pembaruan pemetaan ke artifact dan node aktual:

- **FR-01 (Login):** `lib/auth.js`, `app/actions/auth.js`, `middleware.js`, JWT cookie `scr_session`.
- **FR-02 (Membuat laporan):** `lib/reports.js` (`createReport()`), `lib/gemini.js`, tabel `reports`, `duplicate_checks`, bucket `report-photos`, Supabase PostgREST & Storage + Gemini API.
- **FR-03 (Memperbarui status):** `lib/reports.js` (`updateStatus()`), `app/actions/sarpras.js`, tabel `report_status_logs`.
- **FR-04 (Notifikasi pelaporan):** `lib/notifications.js`, `/api/notifications/poll` (polling 30 detik), `/api/cron/run` (Vercel Cron), `vercel.json`, Resend API (opsional).
- **FR-05 (Riwayat & progres):** `lib/data.js` (`getReportsPage()`, `getReportBundle()`), `app/(dashboard)/pelapor/reports/`.
- **FR-06 (Prioritas perbaikan):** `lib/reports.js` (`assignPriority()`), `app/actions/sarpras.js`, tabel `priorities`.
- **FR-07 (Rekap & statistik):** `lib/statistics.js` (`getStatistics()`), `components/Chart.jsx`, `.next/static` (Chart.js).
- **FR-08 (Feedback perbaikan):** `lib/reports.js` (`submitFeedback()`), `app/actions/reports.js`, tabel `feedback`, transisi otomatis ke `closed`.
- **FR-09 (Kelola akun):** `app/actions/admin.js`, `app/(dashboard)/superadmin/accounts/`, proteksi `requireUser('superadmin')` & `middleware.js`.
- **FR-10 (Kelola master data):** `app/actions/admin.js`, `lib/data.js`, tabel `facility_categories`, `locations`, `facilities`, invalidasi cache `revalidateTag('master-data')`.

---

### I. Halaman 165 — P11 (*7. Analisis Kualitas dan Kegagalan*)

Seluruh 5 skenario pada tabel analisis kualitas & kegagalan disesuaikan dengan arsitektur Next.js + Vercel + Supabase:

| No | Skenario Sebelum (Laravel) | Skenario & Mitigasi Sesudah (Next.js) |
| :-: | :--- | :--- |
| 1 | `PHP-FPM / Nginx crash atau Application Server down` | **`Vercel Serverless Functions tidak tersedia / gangguan`** — data tetap aman di Supabase Cloud; mitigasi via Vercel Runtime Logs, *instant rollback*, dan pemulihan *retry* otomatis oleh Vercel Cron (`/api/cron/run`). |
| 2 | `Database Server (Supabase PostgreSQL) tidak dapat diakses` | **`Supabase Cloud (PostgREST / PostgreSQL / Storage) tidak dapat diakses`** — penanganan galat terpusat via `assertDb()` & Server Actions tanpa membocorkan Environment Variables; penjajaran region `sin1` ↔ `ap-southeast-1` + *managed backup* Supabase. |
| 3 | `Koneksi client terputus saat borrowBook` *(typo template lama)* | **`Koneksi client terputus saat mengirim atau memperbarui laporan`** — pencegahan duplikasi memakai `unique (reporter_id, idempotency_key)` pada tabel `reports`, deteksi duplikasi AI, serta validasi *state machine* P9 pada `updateStatus()`. |
| 4 | `Komunikasi client–server tidak aman` (Session Laravel + `.env`) | **`Komunikasi client–server tidak aman`** — HTTPS (Port 443) menyeluruh, cookie JWT `scr_session` (`HttpOnly`, `SameSite=Lax`, `Secure`), HS256 (`jose`), `bcryptjs`, `middleware.js`, RLS aktif di semua tabel Supabase, dan Vercel Environment Variables. |
| 5 | `Pengguna serentak meningkat` (PHP-FPM workers, kalimat terpotong `"di"`) | **`Pengguna serentak meningkat / latensi antar-endpoint`** — *auto-scaling* Vercel Serverless, Vercel Edge CDN (`.next/static`), region sejajar Singapura (`sin1` ↔ `ap-southeast-1`), `React.cache()`, `unstable_cache`, `Promise.all`, indeks DB (`supabase/schema.sql`), dan *rate limit* 5 laporan/jam (kalimat lengkap). |

---

## 3. Perbaikan Cacat & Typo Bawaan Dokumen Lama

Selain migrasi dari Laravel ke Next.js, revisi ini sekaligus memperbaiki 4 cacat bawaan yang ditemukan saat audit dokumen asli:

1. **Halaman 155 (P10):** Istilah salah tempel `"Aturan Loan ... Loan Service"` → diperbaiki menjadi `"Aturan Laporan ... Report Service"`.
2. **Halaman 160 lama (P11):** Typo `"Application Serve"` → diganti menjadi `"Vercel Cloud Platform"`.
3. **Halaman 161 lama (P11):** Halaman kosong di antara tabel jalur komunikasi dan diagram Deployment → dihilangkan sehingga tata letak rapi dan total halaman tetap 181.
4. **Halaman 165 lama (P11):** Istilah salah tempel `"borrowBook"` dan kalimat terpotong di akhir baris ke-5 (`"...di"`) → diperbaiki menjadi skenario pengiriman/pembaruan laporan dan mitigasi lengkap.

---

## 4. Bagian Dokumen yang Tidak Diubah (Dipertahankan Utuh)

Hasil audit kata kunci penuh pada seluruh 181 halaman menunjukkan bahwa bagian-bagian berikut bersifat **independen terhadap framework (*technology-agnostic*)** dan tidak mengandung satu pun referensi Laravel/PHP/Nginx, sehingga dipertahankan utuh beserta seluruh 38 diagram aslinya:

| Rentang Halaman | Bagian / Bab | Alasan Dipertahankan |
| :--- | :--- | :--- |
| **Halaman 1–3** | Sampul, Pendahuluan, Deskripsi Produk, Karakteristik Pengguna | Konten domain kampus; tidak menyebut teknologi implementasi |
| **Halaman 5–154** | P4 Use Case Diagram & Spesifikasi, P5 Activity Diagram, P6 Sequence Diagram, P7/P8 Class Diagram, P9 State Machine Diagram, P10 Component Diagram (bagian 1–6) | Model kebutuhan fungsional, alur aktivitas, interaksi logis, entitas, siklus hidup status laporan, dan arsitektur komponen logis tetap 100% sesuai dengan implementasi Next.js |
| **Halaman 156** | Lanjutan tabel Traceability P10 | Tidak menyebut teknologi spesifik |
| **Halaman 166–181** | P12 Business Process Model and Notation (BPMN) | Memodelkan aturan bisnis & proses operasional kampus (independen dari *tech stack*) |

---

## 5. Hasil Verifikasi Akhir

Pemeriksaan otomatis terhadap file hasil revisi `docs/SRS_UML_Smart_Campus_Reporting_NextJS.pdf` memastikan:
- **Jumlah halaman:** `181 halaman` (identik dengan dokumen asal; P12 BPMN tetap dimulai pada halaman 166).
- **Sisa istilah teknologi lama:** `0` kemunculan untuk kata kunci `laravel`, `php`, `php-fpm`, `nginx`, `blade`, `eloquent`, `artisan`, `vite`, `queue`, `public/build`, `database/migrations`, `borrowBook`, dan `Loan Service` di seluruh 181 halaman.
- **Pemeriksaan visual:** Seluruh halaman yang dimodifikasi (halaman 4, 155, dan 157–165 termasuk diagram UML Deployment baru di halaman 162) telah dirender dan diperiksa secara visual agar rapi, tanpa teks terpotong, tanpa garis tabel terputus, dan tanpa tumpang tindih diagram.
