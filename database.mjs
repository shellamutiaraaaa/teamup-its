// =====================================================================
// TeamUp - Lapis 3: Basis Data (SQLite bawaan Node.js)
// Berkas ini membuat tabel, kunci, relasi, dan data awal.
// Database tersimpan di satu berkas: teamup.db
// =====================================================================
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('teamup.db');

// Aktifkan pemeriksaan foreign key (bawaan SQLite: mati)
db.exec('PRAGMA foreign_keys = ON;');

// ---------------------------------------------------------------------
// 1. CREATE TABLE
// ---------------------------------------------------------------------
db.exec(`
  -- Tabel mahasiswa (data awal / seed)
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY,
    nama        TEXT NOT NULL,
    nrp         TEXT NOT NULL UNIQUE,
    departemen  TEXT NOT NULL,
    kompetensi  TEXT NOT NULL
  );

  -- Tabel kompetisi (data awal / seed)
  CREATE TABLE IF NOT EXISTS competitions (
    id            INTEGER PRIMARY KEY,
    nama          TEXT NOT NULL,
    kategori      TEXT NOT NULL,
    penyelenggara TEXT NOT NULL,
    tingkat       TEXT NOT NULL,
    deadline      TEXT NOT NULL,           -- format YYYY-MM-DD
    min_anggota   INTEGER NOT NULL CHECK (min_anggota >= 1),
    max_anggota   INTEGER NOT NULL CHECK (max_anggota >= min_anggota)
  );

  -- Tabel utama: tim yang membuka rekrutmen (CRUD penuh)
  CREATE TABLE IF NOT EXISTS teams (
    id                INTEGER PRIMARY KEY,
    nama_tim          TEXT NOT NULL,
    competition_id    INTEGER NOT NULL REFERENCES competitions(id),
    ketua_id          INTEGER NOT NULL REFERENCES users(id),
    kebutuhan         TEXT NOT NULL,       -- posisi/kompetensi yang dicari
    kuota             INTEGER NOT NULL CHECK (kuota >= 1), -- jumlah anggota yang dicari (di luar ketua)
    status_rekrutmen  TEXT NOT NULL DEFAULT 'Open'
                      CHECK (status_rekrutmen IN ('Open', 'Full', 'Closed')),
    created_at        TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );

  -- Tabel pengajuan bergabung ke tim (CRUD)
  CREATE TABLE IF NOT EXISTS team_applications (
    id          INTEGER PRIMARY KEY,
    team_id     INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id     INTEGER NOT NULL REFERENCES users(id),
    posisi      TEXT NOT NULL,
    alasan      TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'Menunggu'
                CHECK (status IN ('Menunggu', 'Diterima', 'Ditolak')),
    created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    UNIQUE (team_id, user_id)              -- BR-01 di level basis data
  );
`);

// ---------------------------------------------------------------------
// 2. DATA AWAL (hanya diisi kalau tabel masih kosong)
// ---------------------------------------------------------------------
const jumlahUser = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;

if (jumlahUser === 0) {
  const tambahUser = db.prepare(
    'INSERT INTO users (nama, nrp, departemen, kompetensi) VALUES (?, ?, ?, ?)'
  );
  [
    ['Raffi Athar Amirullah', '5056241022', 'Bisnis Digital', 'Business Analyst, Pitching'],
    ['Rasyad Egan Dwantara', '5066241034', 'Bisnis Digital', 'Backend, Database'],
    ['Agung Rizki Darmawan', '5056231029', 'Bisnis Digital', 'Frontend, UI/UX'],
    ['Shella Mutiara Putri', '5056241037', 'Bisnis Digital', 'Riset Pasar, Penulisan Proposal'],
    ['Ghaitsa Alya', '5056241002', 'Bisnis Digital', 'Desain Grafis, Presentasi'],
    ['Dimas Pratama', '5025231001', 'Teknik Informatika', 'Machine Learning, Python'],
    ['Nadia Putri', '5009231002', 'Teknik Industri', 'Analisis Data, Excel'],
    ['Bagas Saputra', '5026231003', 'Sistem Informasi', 'Fullstack Web'],
  ].forEach((u) => tambahUser.run(...u));

  const tambahLomba = db.prepare(`
    INSERT INTO competitions (nama, kategori, penyelenggara, tingkat, deadline, min_anggota, max_anggota)
    VALUES (?, ?, ?, ?, ?, ?, ?)`);
  [
    ['Business Plan Competition ITS Expo', 'Bisnis', 'BEM ITS', 'Nasional', '2027-02-15', 3, 5],
    ['PKM Kewirausahaan (PKM-K)', 'PKM', 'Kemdiktisaintek', 'Nasional', '2027-03-10', 3, 5],
    ['Hackathon Smart Campus', 'Teknologi', 'HMTC ITS', 'Internal ITS', '2027-01-20', 2, 4],
    ['Data Analytics Challenge', 'Data', 'HIMASTA ITS', 'Nasional', '2026-11-30', 2, 3], // sudah lewat (demo BR-06)
  ].forEach((c) => tambahLomba.run(...c));

  const tambahTim = db.prepare(`
    INSERT INTO teams (nama_tim, competition_id, ketua_id, kebutuhan, kuota, status_rekrutmen)
    VALUES (?, ?, ?, ?, ?, ?)`);
  tambahTim.run('Tim Kopi Lokal', 1, 1, 'Analis keuangan, desainer pitch deck', 2, 'Open');
  tambahTim.run('Smart Parking ITS', 3, 2, 'Frontend developer', 1, 'Open');
  tambahTim.run('Agrotech PKM', 2, 4, 'Anggota teknik, penulis proposal', 2, 'Open');

  const tambahAjuan = db.prepare(`
    INSERT INTO team_applications (team_id, user_id, posisi, alasan, status)
    VALUES (?, ?, ?, ?, ?)`);
  tambahAjuan.run(1, 7, 'Analis keuangan', 'Terbiasa mengolah data keuangan di Excel.', 'Diterima');
  tambahAjuan.run(1, 5, 'Desainer pitch deck', 'Pernah membuat deck untuk lomba bisnis.', 'Menunggu');
  tambahAjuan.run(2, 8, 'Frontend developer', 'Menguasai React dan Tailwind.', 'Menunggu');
}

export default db;
