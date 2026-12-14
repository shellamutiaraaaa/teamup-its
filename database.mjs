import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
const db = new DatabaseSync(process.env.TEST_DB || fileURLToPath(new URL('./teamup.db', import.meta.url)));
export const run = (sql, ...args) => db.prepare(sql).run(...args);
export const all = (sql, ...args) => db.prepare(sql).all(...args);
export const one = (sql, ...args) => db.prepare(sql).get(...args);
export const date = (days = 0) => new Date(Date.now() + 7 * 3600000 + days * 86400000).toISOString().slice(0, 10);
db.exec(`
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY,name TEXT,role TEXT,dept TEXT,year TEXT,skills TEXT,interest TEXT,portfolio TEXT,
 verified INTEGER DEFAULT 1,active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS categories(name TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS competitions(
 id INTEGER PRIMARY KEY, owner INTEGER REFERENCES users, title TEXT, category TEXT REFERENCES categories(name),
 kind TEXT,level TEXT,fee INTEGER,deadline TEXT,event TEXT,minimum INTEGER,maximum INTEGER,quota INTEGER,
 description TEXT,rules TEXT,guide TEXT,url TEXT,status TEXT,approved INTEGER,news TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS teams(
 id INTEGER PRIMARY KEY,leader INTEGER REFERENCES users,cid INTEGER REFERENCES competitions,
 name TEXT,needs TEXT,capacity INTEGER,deadline TEXT,opened INTEGER);
CREATE TABLE IF NOT EXISTS applications(
 id INTEGER PRIMARY KEY,tid INTEGER REFERENCES teams ON DELETE CASCADE,uid INTEGER REFERENCES users,
 type TEXT,message TEXT,status TEXT,UNIQUE(tid,uid));
CREATE TABLE IF NOT EXISTS registrations(
 id INTEGER PRIMARY KEY,cid INTEGER REFERENCES competitions,uid INTEGER REFERENCES users,tid INTEGER REFERENCES teams,
 contact TEXT,status TEXT DEFAULT 'Terkirim',UNIQUE(cid,uid),UNIQUE(tid));
CREATE TABLE IF NOT EXISTS participants(
 rid INTEGER REFERENCES registrations ON DELETE CASCADE,cid INTEGER REFERENCES competitions,uid INTEGER REFERENCES users,
 PRIMARY KEY(cid,uid));
CREATE TABLE IF NOT EXISTS bookmarks(uid INTEGER REFERENCES users,cid INTEGER REFERENCES competitions ON DELETE CASCADE,PRIMARY KEY(uid,cid));
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,uid INTEGER REFERENCES users,reason TEXT,done INTEGER DEFAULT 0);
`);
if (!one('SELECT id FROM users')) {
  db.exec('BEGIN');
  const people = [['Raffi Athar', 'Bisnis Digital', 'Strategi bisnis, Pitching', 'Fintech', 'Finalis lomba model bisnis kampus'], ['Nadia Putri', 'Sistem Informasi', 'UI/UX, Figma', 'Produk digital', 'Desain aplikasi transportasi'], ['Raka Wijaya', 'Informatika', 'React, Python', 'AI', 'Prototipe deteksi sampah'], ['Alya Salma', 'Desain Komunikasi Visual', 'Branding, Ilustrasi', 'Animasi', 'Identitas visual festival'], ['Dimas Arta', 'Teknik Elektro', 'IoT, Robotika', 'Energi', 'Proyek sensor kualitas udara'], ['Salsa Kirana', 'Statistika', 'Data science, R', 'Analitik', 'Dashboard mobilitas Surabaya'], ['Bima Yusuf', 'Teknik Lingkungan', 'Riset, Penulisan', 'Ekologi', 'Studi sampah pesisir']];
  people.forEach(([n, d, s, i, p], j) => run("INSERT INTO users(name,role,dept,year,skills,interest,portfolio) VALUES(?,'student',?,?,?,?,?)", n, d, String(2024 - j % 3), s, i, p));
  for (const n of ['BEM ITS', 'GEMASTIK', 'Pusat PKM ITS', 'HMTI ITS', 'TechFest Indonesia', 'Komunitas Inovasi']) run("INSERT INTO users(name,role,dept,verified) VALUES(?,'org','Surabaya',?)", n, Number(n !== 'Komunitas Inovasi'));
  run("INSERT INTO users(name,role) VALUES('Admin TeamUp','admin')");
  const cats = ['Bisnis', 'Teknologi', 'Riset', 'Desain', 'Data', 'Robotika', 'Lingkungan'];
  for (const c of cats) run('INSERT INTO categories VALUES(?)', c);
  const events = [['Business Case Competition', 8, 0, 'Analisis strategi ekspansi UMKM lokal dan presentasikan rekomendasi berbasis data.', 2, 3, 0], ['GEMASTIK • Pengembangan Web', 9, 1, 'Bangun aplikasi web untuk menyelesaikan masalah layanan publik.', 2, 3, 0], ['PKM Kewirausahaan', 10, 0, 'Susun proposal usaha mahasiswa dengan produk inovatif dan uji kebutuhan pelanggan.', 3, 5, 0], ['UI/UX Design Challenge', 11, 3, 'Rancang pengalaman belajar digital yang inklusif untuk mahasiswa.', 1, 3, 50000], ['Data Science Challenge', 12, 4, 'Prediksi kebutuhan transportasi dengan data perjalanan perkotaan.', 1, 2, 75000], ['PKM Riset Eksakta', 10, 2, 'Ajukan riset eksperimental dengan metode dan target luaran yang terukur.', 3, 5, 0], ['Robotics Innovation Cup', 11, 5, 'Buat prototipe robot pemilah sampah otomatis.', 2, 4, 100000], ['Green Campus Challenge', 8, 6, 'Kembangkan solusi penghematan energi di kampus.', 1, 4, 0], ['PKM Karsa Cipta', 10, 1, 'Rancang prototipe kreatif berbasis teknologi.', 3, 5, 0], ['Digital Product Sprint', 12, 3, 'Buat prototipe produk digital dalam dua hari.', 1, 1, 0], ['Inovasi Maritim', 8, 2, 'Rancang solusi logistik pesisir.', 2, 4, 0]];
  events.forEach(([t, o, c, d, min, max, f], j) => {
    const k = o === 10 ? 'PKM' : [8, 11].includes(o) ? 'Internal ITS' : 'Eksternal';
    run('INSERT INTO competitions VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', j + 1, o, t, cats[c], k, j === 4 ? 'Internasional' : o === 8 ? 'Kampus' : 'Nasional', f, date(5 + j * 3), date(15 + j * 3), min, max, 30, d, 'Mahasiswa aktif. Siapkan KTM dan ringkasan ide orisinal.', '', j === 1 ? 'https://gemastik.kemdiktisaintek.go.id/' : '', 'Open', Number(j !== 10), '');
  });
  ['Cakrawala', 'BitBuddies', 'Rintis', 'Pixel Pals', 'Data Orbit', 'BioSphere'].forEach((n, i) => run('INSERT INTO teams VALUES(?,?,?,?,?,?,?,1)', i + 1, i + 2, i + 1, n, ['Analis keuangan, Pitching', 'Frontend, UI/UX', 'Pemasaran, Riset pasar', 'UX Writer', 'Python, Statistik', 'Riset, Penulisan'][i], [3, 3, 5, 3, 2, 5][i], date(4 + i * 3)));
  run("INSERT INTO applications(tid,uid,type,message,status) VALUES(1,4,'apply','Desainer','Diterima')");
  db.exec('COMMIT');
}
