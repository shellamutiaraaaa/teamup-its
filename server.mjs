// =====================================================================
// TeamUp - Lapis 2: Backend (Express pada Node.js)
// Menyediakan endpoint GET, POST, PUT, DELETE dan menjalankan aturan bisnis.
// Jalankan: npm start  ->  http://localhost:3000
// =====================================================================
import express from 'express';
import cors from 'cors';
import db from './database.mjs';

const app = express();
app.use(cors());
app.use(express.json());

// ---------------------------------------------------------------------
// Fungsi bantu
// ---------------------------------------------------------------------
const hariIni = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const teks = (v) => (typeof v === 'string' ? v.trim() : '');
const gagal = (res, kode, pesan) => res.status(kode).json({ pesan });

// ---------------------------------------------------------------------
// Prepared statement (tanda ? = placeholder, mencegah SQL injection)
// ---------------------------------------------------------------------
const q = {
  semuaUser: db.prepare('SELECT * FROM users ORDER BY nama'),
  cariUser: db.prepare('SELECT * FROM users WHERE id = ?'),

  semuaLomba: db.prepare('SELECT * FROM competitions ORDER BY deadline'),
  cariLomba: db.prepare('SELECT * FROM competitions WHERE id = ?'),

  semuaTim: db.prepare(`
    SELECT t.*, c.nama AS nama_lomba, c.deadline, c.kategori,
           u.nama AS nama_ketua,
           (SELECT COUNT(*) FROM team_applications a
             WHERE a.team_id = t.id AND a.status = 'Diterima') AS jumlah_diterima
    FROM teams t
    JOIN competitions c ON c.id = t.competition_id
    JOIN users u ON u.id = t.ketua_id
    ORDER BY t.id DESC`),
  cariTim: db.prepare(`
    SELECT t.*, c.deadline, c.max_anggota,
           (SELECT COUNT(*) FROM team_applications a
             WHERE a.team_id = t.id AND a.status = 'Diterima') AS jumlah_diterima
    FROM teams t JOIN competitions c ON c.id = t.competition_id
    WHERE t.id = ?`),
  tambahTim: db.prepare(`
    INSERT INTO teams (nama_tim, competition_id, ketua_id, kebutuhan, kuota)
    VALUES (?, ?, ?, ?, ?)`),
  ubahTim: db.prepare(`
    UPDATE teams SET nama_tim = ?, competition_id = ?, kebutuhan = ?, kuota = ?, status_rekrutmen = ?
    WHERE id = ?`),
  ubahStatusTim: db.prepare('UPDATE teams SET status_rekrutmen = ? WHERE id = ?'),
  hapusTim: db.prepare('DELETE FROM teams WHERE id = ?'),

  semuaAjuan: db.prepare(`
    SELECT a.*, u.nama AS nama_pelamar, u.departemen, u.kompetensi
    FROM team_applications a JOIN users u ON u.id = a.user_id
    WHERE a.team_id = ? ORDER BY a.id DESC`),
  cariAjuan: db.prepare('SELECT * FROM team_applications WHERE id = ?'),
  cekDuplikat: db.prepare('SELECT id FROM team_applications WHERE team_id = ? AND user_id = ?'),
  tambahAjuan: db.prepare(`
    INSERT INTO team_applications (team_id, user_id, posisi, alasan) VALUES (?, ?, ?, ?)`),
  ubahAjuan: db.prepare('UPDATE team_applications SET posisi = ?, alasan = ? WHERE id = ?'),
  ubahStatusAjuan: db.prepare('UPDATE team_applications SET status = ? WHERE id = ?'),
  hapusAjuan: db.prepare('DELETE FROM team_applications WHERE id = ?'),
};

// BR-05: status rekrutmen otomatis menjadi Full saat kuota terpenuhi
// (dan kembali Open bila kuota dinaikkan), kecuali ketua memilih Closed.
function hitungStatus(statusDiminta, kuota, jumlahDiterima) {
  if (statusDiminta === 'Closed') return 'Closed';
  return jumlahDiterima >= kuota ? 'Full' : 'Open';
}

// ---------------------------------------------------------------------
// USERS & COMPETITIONS (data awal, hanya dibaca)
// ---------------------------------------------------------------------
app.get('/users', (req, res) => res.json(q.semuaUser.all()));
app.get('/competitions', (req, res) => res.json(q.semuaLomba.all()));

// ---------------------------------------------------------------------
// TEAMS - tabel utama (CRUD penuh)
// ---------------------------------------------------------------------
app.get('/teams', (req, res) => res.json(q.semuaTim.all()));

app.get('/teams/:id', (req, res) => {
  const tim = q.cariTim.get(Number(req.params.id));
  if (!tim) return gagal(res, 404, 'Tim tidak ditemukan.');
  res.json(tim);
});

// Validasi input tim (dipakai oleh POST dan PUT)
function validasiTim(body) {
  const nama_tim = teks(body.nama_tim);
  const kebutuhan = teks(body.kebutuhan);
  const competition_id = Number(body.competition_id);
  const kuota = Number(body.kuota);

  if (nama_tim.length < 3) return { error: 'Nama tim minimal 3 karakter.' };
  if (!kebutuhan) return { error: 'Kebutuhan anggota wajib diisi.' };
  if (!Number.isInteger(kuota) || kuota < 1)
    return { error: 'Kuota harus bilangan bulat minimal 1.' };

  const lomba = q.cariLomba.get(competition_id);
  if (!lomba) return { error: 'Kompetisi tidak ditemukan.' };

  // Kuota + ketua tidak boleh melebihi batas anggota kompetisi
  if (kuota + 1 > lomba.max_anggota)
    return { error: `Kuota terlalu besar. Kompetisi ini maksimal ${lomba.max_anggota} orang termasuk ketua.` };

  return { nama_tim, kebutuhan, competition_id, kuota, lomba };
}

app.post('/teams', (req, res) => {
  const v = validasiTim(req.body);
  if (v.error) return gagal(res, 400, v.error);

  const ketua_id = Number(req.body.ketua_id);
  if (!q.cariUser.get(ketua_id)) return gagal(res, 400, 'Ketua tim tidak ditemukan.');

  // BR-06: kompetisi yang lewat deadline tidak menerima tim baru
  if (v.lomba.deadline < hariIni())
    return gagal(res, 400, 'Deadline kompetisi sudah lewat. Tim baru tidak bisa dibuat.');

  const hasil = q.tambahTim.run(v.nama_tim, v.competition_id, ketua_id, v.kebutuhan, v.kuota);
  res.status(201).json(q.cariTim.get(Number(hasil.lastInsertRowid)));
});

app.put('/teams/:id', (req, res) => {
  const id = Number(req.params.id);
  const tim = q.cariTim.get(id);
  if (!tim) return gagal(res, 404, 'Tim tidak ditemukan.');

  const v = validasiTim(req.body);
  if (v.error) return gagal(res, 400, v.error);

  // BR-03: kuota tidak boleh lebih kecil dari anggota yang sudah diterima
  if (v.kuota < tim.jumlah_diterima)
    return gagal(res, 400, `Kuota tidak boleh kurang dari ${tim.jumlah_diterima} anggota yang sudah diterima.`);

  const status = hitungStatus(req.body.status_rekrutmen, v.kuota, tim.jumlah_diterima);
  q.ubahTim.run(v.nama_tim, v.competition_id, v.kebutuhan, v.kuota, status, id);
  res.json(q.cariTim.get(id));
});

app.delete('/teams/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!q.cariTim.get(id)) return gagal(res, 404, 'Tim tidak ditemukan.');
  q.hapusTim.run(id); // pengajuan ikut terhapus (ON DELETE CASCADE)
  res.status(204).end();
});

// ---------------------------------------------------------------------
// TEAM APPLICATIONS - pengajuan bergabung (CRUD + aturan bisnis)
// ---------------------------------------------------------------------
app.get('/teams/:id/applications', (req, res) => {
  res.json(q.semuaAjuan.all(Number(req.params.id)));
});

app.post('/applications', (req, res) => {
  const team_id = Number(req.body.team_id);
  const user_id = Number(req.body.user_id);
  const posisi = teks(req.body.posisi);
  const alasan = teks(req.body.alasan);

  const tim = q.cariTim.get(team_id);
  if (!tim) return gagal(res, 404, 'Tim tidak ditemukan.');
  if (!q.cariUser.get(user_id)) return gagal(res, 400, 'Mahasiswa tidak ditemukan.');
  if (!posisi) return gagal(res, 400, 'Posisi wajib diisi.');
  if (alasan.length < 10) return gagal(res, 400, 'Alasan minimal 10 karakter.');
  if (tim.ketua_id === user_id) return gagal(res, 400, 'Ketua tidak perlu melamar ke timnya sendiri.');

  // BR-01: satu mahasiswa hanya boleh melamar sekali ke tim yang sama
  if (q.cekDuplikat.get(team_id, user_id))
    return gagal(res, 409, 'Kamu sudah pernah mengajukan diri ke tim ini.');

  // BR-02: pengajuan hanya bisa saat rekrutmen Open dan deadline belum lewat
  if (tim.status_rekrutmen !== 'Open')
    return gagal(res, 400, `Rekrutmen tim ini berstatus ${tim.status_rekrutmen}. Pengajuan ditolak.`);
  if (tim.deadline < hariIni())
    return gagal(res, 400, 'Deadline kompetisi sudah lewat. Pengajuan ditolak.');

  const hasil = q.tambahAjuan.run(team_id, user_id, posisi, alasan);
  res.status(201).json(q.cariAjuan.get(Number(hasil.lastInsertRowid)));
});

// Ubah isi pengajuan (hanya selama masih Menunggu)
app.put('/applications/:id', (req, res) => {
  const id = Number(req.params.id);
  const ajuan = q.cariAjuan.get(id);
  if (!ajuan) return gagal(res, 404, 'Pengajuan tidak ditemukan.');
  if (ajuan.status !== 'Menunggu')
    return gagal(res, 400, 'Pengajuan yang sudah diproses tidak bisa diubah.');

  const posisi = teks(req.body.posisi);
  const alasan = teks(req.body.alasan);
  if (!posisi) return gagal(res, 400, 'Posisi wajib diisi.');
  if (alasan.length < 10) return gagal(res, 400, 'Alasan minimal 10 karakter.');

  q.ubahAjuan.run(posisi, alasan, id);
  res.json(q.cariAjuan.get(id));
});

// Terima / tolak pengajuan
app.put('/applications/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const status = req.body.status;
  const pelaku = Number(req.body.acting_user_id);

  const ajuan = q.cariAjuan.get(id);
  if (!ajuan) return gagal(res, 404, 'Pengajuan tidak ditemukan.');
  if (!['Diterima', 'Ditolak'].includes(status))
    return gagal(res, 400, 'Status harus Diterima atau Ditolak.');

  const tim = q.cariTim.get(ajuan.team_id);

  // BR-04: hanya ketua tim yang boleh menerima atau menolak
  if (tim.ketua_id !== pelaku)
    return gagal(res, 403, 'Hanya ketua tim yang dapat menerima atau menolak pengajuan.');

  if (ajuan.status !== 'Menunggu')
    return gagal(res, 400, 'Pengajuan ini sudah diproses sebelumnya.');

  if (status === 'Diterima') {
    // BR-03: jumlah anggota tidak boleh melebihi kuota
    if (tim.jumlah_diterima >= tim.kuota)
      return gagal(res, 400, 'Kuota tim sudah penuh. Pengajuan tidak bisa diterima.');
  }

  q.ubahStatusAjuan.run(status, id);

  // BR-05: perbarui status rekrutmen otomatis
  const timBaru = q.cariTim.get(tim.id);
  q.ubahStatusTim.run(
    hitungStatus(timBaru.status_rekrutmen, timBaru.kuota, timBaru.jumlah_diterima),
    tim.id
  );

  res.json(q.cariAjuan.get(id));
});

app.delete('/applications/:id', (req, res) => {
  const id = Number(req.params.id);
  const ajuan = q.cariAjuan.get(id);
  if (!ajuan) return gagal(res, 404, 'Pengajuan tidak ditemukan.');

  // BR-11: pengajuan yang sudah Diterima tidak bisa dibatalkan biasa
  if (ajuan.status === 'Diterima')
    return gagal(res, 400, 'Pengajuan yang sudah diterima tidak bisa dibatalkan.');

  q.hapusAjuan.run(id);
  res.status(204).end();
});

// ---------------------------------------------------------------------
app.listen(3000, () => console.log('Backend TeamUp berjalan di http://localhost:3000'));
