# TeamUp — Platform Rekrutmen Tim Lomba & PKM Mahasiswa ITS

Proyek Akhir (Skenario Build) — Pemrograman Web dan Mobile DG234507 Kelas G, Semester Gasal 2026/2027

**Anggota:** Raffi Athar Amirullah (5056241022) · Rasyad Egan Dwantara (5066241034) · Agung Rizki Darmawan (5056231029) · Shella Mutiara Putri (5056241037) · Ghaitsa Alya (5056241002)

## Alur bisnis inti

Ketua tim membuka rekrutmen untuk satu kompetisi → mahasiswa mengajukan diri → ketua menerima atau menolak → status rekrutmen otomatis menjadi **Full** saat kuota terpenuhi.

Fitur lain dari rancangan awal (portal penyelenggara, admin, kalender, portofolio, PKM Hub) masuk ke **pengembangan tahap berikutnya** dan dibahas di kajian bisnis.

## Arsitektur tiga lapis

| Lapis | Teknologi | Berkas | Port |
|---|---|---|---|
| Frontend | React + Vite (fetch) | `frontend/src/App.jsx`, `frontend/src/components/*`, `frontend/src/api.js` | 5173 |
| Backend | Express pada Node.js | `backend/server.mjs` | 3000 |
| Basis data | SQLite bawaan Node.js (`node:sqlite`) | `backend/database.mjs` → `backend/teamup.db` | – |

## Cara menjalankan

Syarat: **Node.js 22.13 atau lebih baru** (cek dengan `node -v`).

```bash
# Terminal 1 — backend
cd backend
npm install
npm start            # http://localhost:3000

# Terminal 2 — frontend
cd frontend
npm install
npm run dev          # buka http://localhost:5173
```

Reset data ke kondisi awal: hentikan backend, jalankan `npm run reset-db` di folder `backend`, lalu `npm start` lagi.

> Peringatan "SQLite is an experimental feature" di terminal itu normal, bukan error.

## Basis data

ERD: `docs/ERD-TeamUp.png` (sumber: `docs/erd.dot`)

| Tabel | Peran | Isi |
|---|---|---|
| `users` | Data awal | 8 mahasiswa contoh |
| `competitions` | Data awal | 4 kompetisi (1 sudah lewat deadline untuk demo) |
| `teams` | **Tabel utama, CRUD penuh** | FK ke `competitions` dan `users` (ketua) |
| `team_applications` | CRUD | FK ke `teams` dan `users`, UNIQUE(team_id, user_id) |

Relasi: kompetisi 1:N tim · mahasiswa 1:N tim (sebagai ketua) · tim 1:N pengajuan · mahasiswa 1:N pengajuan.

## Endpoint API

| Metode | Endpoint | Fungsi |
|---|---|---|
| GET | `/users` | Daftar mahasiswa |
| GET | `/competitions` | Daftar kompetisi |
| GET | `/teams` | Daftar tim + nama lomba, ketua, jumlah diterima |
| GET | `/teams/:id` | Detail satu tim |
| POST | `/teams` | Buat tim |
| PUT | `/teams/:id` | Ubah tim |
| DELETE | `/teams/:id` | Hapus tim (pengajuan ikut terhapus) |
| GET | `/teams/:id/applications` | Daftar pengajuan satu tim |
| POST | `/applications` | Kirim pengajuan |
| PUT | `/applications/:id` | Ubah isi pengajuan (selama Menunggu) |
| PUT | `/applications/:id/status` | Terima / tolak pengajuan |
| DELETE | `/applications/:id` | Batalkan pengajuan |

## Aturan bisnis yang dijalankan backend

| Kode | Aturan | Endpoint | Respons bila dilanggar |
|---|---|---|---|
| BR-01 | Mahasiswa tidak boleh melamar dua kali ke tim yang sama | POST /applications | 409 |
| BR-02 | Pengajuan hanya bila rekrutmen Open dan deadline belum lewat | POST /applications | 400 |
| BR-03 | Anggota diterima tidak boleh melebihi kuota; kuota tidak boleh diturunkan di bawah jumlah diterima | PUT /applications/:id/status, PUT /teams/:id | 400 |
| BR-04 | Hanya ketua tim yang boleh menerima/menolak | PUT /applications/:id/status | 403 |
| BR-05 | Status otomatis Full saat kuota terpenuhi, kembali Open bila kuota dinaikkan | otomatis | – |
| BR-06 | Tim baru tidak bisa dibuat untuk kompetisi yang lewat deadline | POST /teams | 400 |
| BR-11 | Pengajuan yang sudah Diterima tidak bisa dibatalkan | DELETE /applications/:id | 400 |

Validasi input: nama tim minimal 3 karakter, kebutuhan wajib diisi, kuota bilangan bulat ≥ 1 dan (kuota + ketua) ≤ batas anggota lomba, posisi wajib diisi, alasan minimal 10 karakter.

Login tidak diwajibkan brief, jadi pengguna disimulasikan dengan menu **"Masuk sebagai"** di kanan atas.

## Pembagian peran dan berkas (untuk commit masing-masing)

| Peran | Anggota | Berkas yang di-commit | Luaran |
|---|---|---|---|
| Analis Bisnis | _(isi)_ | `docs/` (kajian bisnis, catatan wawancara), README bagian aturan bisnis | 4 |
| Backend & Basis Data (2 orang) | _(isi)_ | `backend/database.mjs`, `backend/server.mjs` (bagi per endpoint: teams vs applications) | 1, 2 |
| Frontend | _(isi)_ | `frontend/src/*` | 1 |
| Pengujian & Demo | _(isi)_ | `docs/skenario-demo.md`, perbaikan bug | 5 |

Setiap anggota wajib commit dari akun GitHub sendiri dan bisa menjelaskan serta mengubah berkas miliknya saat demo.
