import express from 'express';
import { all, one, run, date } from './database.mjs';
const app = express();
export default app;
app.use(express.json({
  limit: '32kb'
}));
const check = (ok, msg = 'Akses ditolak') => {
  if (!ok) throw new Error(msg);
};
const members = t => [t.leader, ...all("SELECT uid FROM applications WHERE tid=? AND status='Diterima'", t.id).map(a => a.uid)];
const locked = t => one('SELECT id FROM registrations WHERE tid=?', t.id);
const available = c => c?.approved && c.status === 'Open' && c.deadline >= date() && one('SELECT active AND verified ok FROM users WHERE id=?', c.owner).ok;
const recruiting = t => available(one('SELECT * FROM competitions WHERE id=?', t.cid)) && t.opened && !locked(t) && t.deadline >= date();
function state(u) {
  const admin = u.role === 'admin';
  const competitions = all("SELECT * FROM competitions WHERE (approved AND status!='Draft' AND owner IN (SELECT id FROM users WHERE verified AND active)) OR owner=? OR ? ORDER BY deadline", u.id, +admin);
  const teams = all('SELECT * FROM teams').filter(t => competitions.some(c => c.id === t.cid)).map(t => {
    const people = members(t);
    return {
      ...t,
      people,
      locked: !!locked(t),
      state: people.length >= t.capacity ? 'Full' : recruiting(t) ? 'Open' : 'Closed'
    };
  });
  return {
    today: date(),
    me: u,
    users: all('SELECT * FROM users'),
    competitions,
    teams,
    categories: all('SELECT name FROM categories').map(x => x.name),
    applications: all('SELECT * FROM applications WHERE uid=? OR tid IN (SELECT id FROM teams WHERE leader=?)', u.id, u.id),
    registrations: all('SELECT * FROM registrations WHERE cid IN (SELECT id FROM competitions WHERE owner=?) OR id IN (SELECT rid FROM participants WHERE uid=?)', u.id, u.id),
    bookmarks: all('SELECT cid FROM bookmarks WHERE uid=?', u.id).map(x => x.cid),
    reports: admin ? all('SELECT * FROM reports') : []
  };
}
export function handle(uid, method, path, b = {}) {
  const u = one('SELECT * FROM users WHERE id=?', uid);
  check(u?.active, 'Akun tidak aktif. Pilih akun lain.');
  const [resource, key] = path.split('/');
  const id = Number(key) || 0;
  const post = method === 'POST',
    put = method === 'PUT',
    del = method === 'DELETE';
  const str = (k, min = 1, max = 500) => {
    const v = String(b[k] ?? '').trim();
    check(v.length >= min && v.length <= max, 'Panjang isian harus ' + min + '–' + max + ' karakter.');
    return v;
  };
  const num = (k, min = 1, max = 9999) => {
    const v = Number(b[k]);
    check(String(b[k] ?? '').trim() && Number.isInteger(v) && v >= min && v <= max, 'Angka harus bulat antara ' + min + ' dan ' + max + '.');
    return v;
  };
  const pick = (k, options) => {
    check(options.includes(b[k]), 'Pilihan tidak valid.');
    return b[k];
  };
  const link = k => {
    const v = str(k, 0);
    check(!v || /^https:\/\/[^\s]+$/i.test(v), 'Gunakan tautan https://');
    return v;
  };
  const day = (k, min, max = '9999-12-31') => {
    const v = str(k);
    check(/^\d{4}-\d\d-\d\d$/.test(v) && v >= min && v <= max && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().startsWith(v), 'Tanggal harus antara ' + min + ' dan ' + max + '.');
    return v;
  };
  const student = u.role === 'student',
    admin = u.role === 'admin';
  const team = i => one('SELECT * FROM teams WHERE id=?', i);
  const contest = i => one('SELECT * FROM competitions WHERE id=?', i);
  if (method === 'GET' && resource === 'state') return state(u);
  if (resource === 'profile' && put) {
    run('UPDATE users SET name=?,dept=?,year=?,skills=?,interest=?,portfolio=? WHERE id=?', str('name', 2, 65), str('dept'), str('year', 0, 4), str('skills', 0), str('interest', 0), str('portfolio', 0), uid);
  } else if (resource === 'bookmarks' && student && (post || del)) {
    check(contest(id)?.approved);
    run(post ? 'INSERT OR IGNORE INTO bookmarks VALUES(?,?)' : 'DELETE FROM bookmarks WHERE uid=? AND cid=?', uid, id);
  } else if (resource === 'teams' && student) {
    const t = team(id);
    if (!post) check(t?.leader === uid);
    check(!t || !locked(t), 'Tim terdaftar tidak bisa diubah.');
    if (del) {
      check(members(t).length === 1, 'Keluarkan anggota sebelum menghapus tim.');
      run('DELETE FROM teams WHERE id=?', id);
    } else {
      check(put || post);
      const c = contest(post ? num('cid') : t.cid);
      check(available(c) && c.maximum > 1, 'Kompetisi tertutup atau khusus individu.');
      const args = [str('name', 2, 50), str('needs', 2, 160), num('capacity', Math.max(c.minimum, post ? 1 : members(t).length), c.maximum), day('deadline', date(), c.deadline), num('opened', 0, 1)];
      if (post) run('INSERT INTO teams(name,needs,capacity,deadline,opened,leader,cid) VALUES(?,?,?,?,?,?,?)', ...args, uid, c.id);else run('UPDATE teams SET name=?,needs=?,capacity=?,deadline=?,opened=? WHERE id=?', ...args, id);
    }
  } else if (resource === 'applications' && student) {
    const a = one('SELECT * FROM applications WHERE id=?', id);
    const t = team(post ? num('tid') : a?.tid || 0);
    check(t && !locked(t), 'Tim tidak tersedia atau sudah terdaftar.');
    if (post) {
      const type = pick('type', ['invite', 'apply']);
      const target = type === 'invite' ? num('uid') : uid;
      check(type === 'invite' ? t.leader === uid : t.leader !== uid);
      check(target !== t.leader && one("SELECT id FROM users WHERE id=? AND active AND role='student'", target));
      check(recruiting(t) && members(t).length < t.capacity, 'Rekrutmen sudah ditutup atau penuh.');
      check(!one('SELECT id FROM applications WHERE uid=? AND tid=?', target, t.id), 'Pengajuan atau undangan sudah ada.');
      run("INSERT INTO applications(tid,uid,type,message,status) VALUES(?,?,?,?,'Menunggu')", t.id, target, type, str('message'));
    } else if (del) {
      check(a.status === 'Menunggu', 'Hanya pengajuan yang menunggu bisa dibatalkan.');
      check(uid === (a.type === 'invite' ? t.leader : a.uid));
      run('DELETE FROM applications WHERE id=?', id);
    } else if (put) {
      const status = pick('status', ['Diterima', 'Ditolak', 'Dikeluarkan']);
      if (status === 'Dikeluarkan') check(t.leader === uid && a.status === 'Diterima');else {
        check(a.status === 'Menunggu' && uid === (a.type === 'invite' ? a.uid : t.leader));
        if (status === 'Diterima') check(recruiting(t) && members(t).length < t.capacity, 'Kuota penuh atau rekrutmen ditutup.');
      }
      run('UPDATE applications SET status=? WHERE id=?', status, id);
    } else check(false);
  } else if (resource === 'registrations' && post && student) {
    const c = contest(num('cid')),
      t = b.tid ? team(num('tid')) : null;
    check(available(c) && !c.url, 'Gunakan jalur resmi atau periksa tenggat.');
    if (b.tid) check(t?.leader === uid && t.cid === c.id);
    const list = t ? members(t) : [uid];
    check(list.length >= c.minimum && list.length <= c.maximum, 'Jumlah anggota belum memenuhi syarat.');
    check(one('SELECT count(*) n FROM registrations WHERE cid=?', c.id).n < c.quota, 'Kuota pendaftaran penuh.');
    for (const p of list) check(one('SELECT active FROM users WHERE id=?', p).active && !one('SELECT rid FROM participants WHERE uid=? AND cid=?', p, c.id), 'Ada peserta nonaktif atau sudah terdaftar.');
    const contact = str('contact', 5, 120);
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact), 'Email tidak valid.');
    const rid = run('INSERT INTO registrations(cid,uid,tid,contact) VALUES(?,?,?,?)', c.id, uid, t?.id ?? null, contact).lastInsertRowid;
    for (const p of list) run('INSERT INTO participants VALUES(?,?,?)', rid, c.id, p);
    if (t) run("UPDATE applications SET status='Ditolak' WHERE tid=? AND status='Menunggu'", t.id);
  } else if (resource === 'registrations' && put) {
    const r = one('SELECT * FROM registrations WHERE id=?', id);
    check(r && contest(r.cid).owner === uid);
    run('UPDATE registrations SET status=? WHERE id=?', pick('status', ['Diverifikasi', 'Perlu revisi']), id);
  } else if (resource === 'competitions' && u.role === 'org') {
    const c = contest(id);
    check(post || c?.owner === uid);
    if (del) {
      check(!one('SELECT id FROM teams WHERE cid=?', id) && !one('SELECT id FROM registrations WHERE cid=?', id), 'Masih ada tim atau pendaftaran.');
      run('DELETE FROM competitions WHERE id=?', id);
    } else {
      check(post || put);
      const status = pick('status', ['Draft', 'Open', 'Closed', 'Completed']);
      check(u.verified || status === 'Draft', 'Tunggu verifikasi admin.');
      const min = num('minimum', 1, 50),
        dateEnd = day('deadline', status === 'Open' ? date() : '2000-01-01');
      const args = [str('title', 3, 80), pick('category', all('SELECT name FROM categories').map(x => x.name)), pick('kind', ['Internal ITS', 'Eksternal', 'PKM']), str('level'), num('fee', 0, 99999999), dateEnd, day('event', dateEnd), min, num('maximum', min, 50), num('quota'), str('description'), str('rules'), link('guide'), link('url'), status];
      if (post) run('INSERT INTO competitions(title,category,kind,level,fee,deadline,event,minimum,maximum,quota,description,rules,guide,url,status,approved,owner) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?)', ...args, uid);else {
        const used = one('SELECT id FROM teams WHERE cid=?', id) || one('SELECT id FROM registrations WHERE cid=?', id);
        if (used) check(status !== 'Draft' && min === c.minimum && args[8] === c.maximum && args[13] === c.url && args[9] >= one('SELECT count(*) n FROM registrations WHERE cid=?', id).n, 'Ada tim atau peserta. Pertahankan batas anggota, jalur daftar dan kuota yang cukup.');
        const same = args.slice(0, -1).every((v, i) => v === Object.values(c)[i + 2]);
        run('UPDATE competitions SET title=?,category=?,kind=?,level=?,fee=?,deadline=?,event=?,minimum=?,maximum=?,quota=?,description=?,rules=?,guide=?,url=?,status=?,approved=? WHERE id=?', ...args, same && status !== 'Draft' ? c.approved : 0, id);
      }
    }
  } else if (resource === 'news' && put && contest(id)?.owner === uid) run('UPDATE competitions SET news=? WHERE id=?', str('news'), id);else if (resource === 'reports' && post) run('INSERT INTO reports(uid,reason) VALUES(?,?)', uid, str('reason'));else if (admin && put && resource === 'reports') run('UPDATE reports SET done=1 WHERE id=?', id);else if (admin && post && resource === 'categories') run('INSERT INTO categories VALUES(?)', str('name', 2, 30));else if (admin && del && resource === 'categories') run('DELETE FROM categories WHERE name=?', str('name'));else if (admin && put && resource === 'users' && id !== uid) {
    const field = pick('field', ['active', 'verified']);
    run('UPDATE users SET ' + field + '=1-' + field + ' WHERE id=?', id);
  } else if (admin && put && resource === 'approval') {
    const c = contest(id);
    check(c && c.status !== 'Draft' && one('SELECT verified FROM users WHERE id=?', c.owner).verified, 'Verifikasi penyelenggara dahulu.');
    run('UPDATE competitions SET approved=1-approved WHERE id=?', id);
  } else check(false);
  return state(one('SELECT * FROM users WHERE id=?', uid));
}
app.use('/api', (req, res) => {
  try {
    run('BEGIN IMMEDIATE');
    const result = handle(Number(req.get('X-Demo-User') || 1), req.method, req.path.slice(1), req.body);
    run('COMMIT');
    res.json(result);
  } catch (e) {
    run('ROLLBACK');
    res.status(400).json({
      error: e.code ? 'Data tidak valid, duplikat atau masih digunakan.' : e.message
    });
  }
});
