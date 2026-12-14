// Panel detail tim: kirim pengajuan (POST), lihat (GET), ubah (PUT),
// terima/tolak (PUT status), dan batalkan (DELETE)
import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function ApplicationPanel({ team, currentUserId, notify, onChanged }) {
  const [apps, setApps] = useState([]);
  const [posisi, setPosisi] = useState('');
  const [alasan, setAlasan] = useState('');
  const [editingId, setEditingId] = useState(null);

  const isLeader = team.ketua_id === currentUserId;

  const load = () => api.applications(team.id).then(setApps);
  useEffect(() => { load(); }, [team.id]);

  const refresh = () => { load(); onChanged(); };

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.updateApplication(editingId, { posisi, alasan });
        notify('ok', 'Pengajuan diperbarui.');
      } else {
        await api.apply({ team_id: team.id, user_id: currentUserId, posisi, alasan });
        notify('ok', 'Pengajuan terkirim.');
      }
      setPosisi(''); setAlasan(''); setEditingId(null);
      refresh();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const decide = async (app, status) => {
    try {
      await api.decide(app.id, status, currentUserId);
      notify('ok', `Pengajuan ${app.nama_pelamar} ${status.toLowerCase()}.`);
      refresh();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const cancel = async (app) => {
    if (!confirm('Batalkan pengajuan ini?')) return;
    try {
      await api.deleteApplication(app.id);
      notify('ok', 'Pengajuan dibatalkan.');
      refresh();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const startEdit = (app) => {
    setEditingId(app.id); setPosisi(app.posisi); setAlasan(app.alasan);
  };

  return (
    <div className="panel">
      <h2>{team.nama_tim}</h2>
      <p className="muted">{team.nama_lomba} · status <b>{team.status_rekrutmen}</b> · {team.jumlah_diterima}/{team.kuota} diterima</p>

      {!isLeader && (
        <form className="card form" onSubmit={submit}>
          <h3>{editingId ? 'Ubah Pengajuan' : 'Ajukan Diri ke Tim Ini'}</h3>
          <label>Posisi yang dilamar
            <input value={posisi} onChange={(e) => setPosisi(e.target.value)} placeholder="contoh: Frontend developer" />
          </label>
          <label>Alasan / pengalaman
            <textarea rows={3} value={alasan} onChange={(e) => setAlasan(e.target.value)}
              placeholder="Minimal 10 karakter" />
          </label>
          <div className="actions">
            {editingId && (
              <button type="button" className="btn" onClick={() => { setEditingId(null); setPosisi(''); setAlasan(''); }}>
                Batal ubah
              </button>
            )}
            <button className="btn primary">{editingId ? 'Simpan' : 'Kirim Pengajuan'}</button>
          </div>
        </form>
      )}

      <h3 className="section-title">Daftar Pengajuan ({apps.length})</h3>
      {apps.length === 0 && <div className="empty">Belum ada pengajuan.</div>}
      {apps.map((a) => {
        const isMine = a.user_id === currentUserId;
        return (
          <div key={a.id} className="card app-item">
            <div className="team-head">
              <b>{a.nama_pelamar}</b>
              <span className={`badge ${a.status.toLowerCase()}`}>{a.status}</span>
            </div>
            <p className="muted">{a.departemen} · {a.kompetensi}</p>
            <p><b>{a.posisi}</b> — {a.alasan}</p>
            <div className="actions">
              {/* Tombol terima/tolak selalu tampil untuk pengajuan Menunggu agar BR-04 bisa didemokan */}
              {a.status === 'Menunggu' && (
                <>
                  <button className="btn small ok" onClick={() => decide(a, 'Diterima')}>Terima</button>
                  <button className="btn small danger" onClick={() => decide(a, 'Ditolak')}>Tolak</button>
                </>
              )}
              {isMine && a.status === 'Menunggu' && (
                <button className="btn small" onClick={() => startEdit(a)}>Ubah</button>
              )}
              {(isMine || isLeader) && (
                <button className="btn small" onClick={() => cancel(a)}>Batalkan</button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
