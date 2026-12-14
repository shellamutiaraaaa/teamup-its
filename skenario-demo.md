# Skenario Demo & Presentasi (10 menit)

**Persiapan sebelum kelas:** jalankan `npm run reset-db` lalu `npm start` (backend) dan `npm run dev` (frontend). Buka DevTools → tab **Network** agar status 400/403/409 terlihat.

| Menit | Bagian | Pembicara | Yang ditunjukkan |
|---|---|---|---|
| 0–1 | Masalah & solusi | Analis Bisnis | Hasil wawancara 5 mahasiswa: sulit cari partner lomba lintas departemen |
| 1–2 | ERD & arsitektur | Backend | `docs/ERD-TeamUp.png`, 3 lapis, port 5173 ↔ 3000 |
| 2–6 | Demo CRUD + aturan bisnis | Frontend + Pengujian | Langkah di bawah |
| 6–7 | Persistensi | Backend | Matikan & jalankan lagi backend → data tetap ada |
| 7–9 | Kajian bisnis | Analis Bisnis | Alternatif, TCO, rekomendasi |
| 9–10 | Penutup | Semua | Pengembangan berikutnya |

## Langkah demo

1. **READ** — Tampilkan daftar tim. Pakai filter kompetisi.
2. **Input tidak valid** — Masuk sebagai *Agung*, klik **+ Buat Tim**, kosongkan nama → muncul pesan merah "Nama tim minimal 3 karakter." (Network: 400).
3. **BR-06** — Pilih kompetisi *Data Analytics Challenge* (deadline lewat) → ditolak 400.
4. **CREATE** — Buat tim valid: kompetisi *Hackathon Smart Campus*, kuota 1.
5. **UPDATE** — Klik **Ubah** pada tim itu, ganti kebutuhan → tersimpan.
6. **Pengajuan** — Masuk sebagai *Dimas*, buka tim Agung, kirim pengajuan.
7. **BR-01** — Kirim pengajuan yang sama lagi → ditolak 409.
8. **BR-04** — Masih sebagai *Dimas*, klik **Terima** → ditolak 403 "Hanya ketua tim…".
9. **Terima + BR-05** — Masuk sebagai *Agung*, klik **Terima** → status tim otomatis **Full**.
10. **BR-02** — Masuk sebagai *Nadia*, coba melamar ke tim yang Full → ditolak 400.
11. **BR-11** — Klik **Batalkan** pada pengajuan yang Diterima → ditolak 400.
12. **BR-03** — Masuk sebagai *Raffi*, buka *Tim Kopi Lokal*, terima Ghaitsa (2/2, Full). Klik **Ubah**, ganti kuota jadi 1 → ditolak 400 "Kuota tidak boleh kurang dari 2…".
13. **DELETE** — Hapus tim buatan Agung → hilang dari daftar.

## Persiapan tanya jawab (contoh pertanyaan dosen)

- Kenapa ada `UNIQUE(team_id, user_id)` padahal backend sudah cek duplikat? → Lapisan pengaman kedua di level basis data.
- Apa fungsi tanda `?` di `db.prepare`? → Placeholder, mencegah SQL injection.
- Kenapa validasi di backend, bukan hanya di form? → Form bisa dilewati (misal lewat Postman); backend adalah penjaga terakhir.
- Bagaimana BR-05 bekerja? → Fungsi `hitungStatus()` di `server.mjs` menghitung ulang status setelah setiap keputusan/ubah kuota.
- Coba ubah alasan minimal menjadi 20 karakter → ganti angka `10` di `server.mjs` (POST dan PUT `/applications`).
- Coba tambahkan kolom baru → tambah di `CREATE TABLE`, `reset-db`, lalu di query dan form.
