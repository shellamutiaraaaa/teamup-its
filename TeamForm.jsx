// Form untuk membuat (POST) dan mengubah (PUT) tim
import { useState } from 'react';

export default function TeamForm({ competitions, initial, ketuaName, onSave, onCancel }) {
  const [form, setForm] = useState({
    nama_tim: initial?.nama_tim ?? '',
    competition_id: initial?.competition_id ?? competitions[0]?.id ?? '',
    kebutuhan: initial?.kebutuhan ?? '',
    kuota: initial?.kuota ?? 1,
    status_rekrutmen: initial?.status_rekrutmen ?? 'Open',
  });

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    // Validasi utama ada di backend agar tidak bisa dilewati
    onSave({ ...form, competition_id: Number(form.competition_id), kuota: Number(form.kuota) });
  };

  return (
    <form className="card form" onSubmit={submit}>
      <h3>{initial ? 'Ubah Tim' : 'Buat Tim Baru'}</h3>
      <p className="muted">Ketua tim: <b>{ketuaName}</b></p>

      <label>Nama tim
        <input value={form.nama_tim} onChange={set('nama_tim')} placeholder="contoh: Tim Kopi Lokal" />
      </label>

      <label>Kompetisi
        <select value={form.competition_id} onChange={set('competition_id')}>
          {competitions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nama} (deadline {c.deadline}, maks {c.max_anggota} orang)
            </option>
          ))}
        </select>
      </label>

      <label>Kebutuhan anggota
        <textarea value={form.kebutuhan} onChange={set('kebutuhan')} rows={2}
          placeholder="contoh: Frontend developer, analis keuangan" />
      </label>

      <div className="row">
        <label>Kuota anggota dicari
          <input type="number" value={form.kuota} onChange={set('kuota')} />
        </label>
        {initial && (
          <label>Status rekrutmen
            <select value={form.status_rekrutmen} onChange={set('status_rekrutmen')}>
              <option value="Open">Open</option>
              <option value="Closed">Closed</option>
            </select>
          </label>
        )}
      </div>

      <div className="actions">
        <button type="button" className="btn" onClick={onCancel}>Batal</button>
        <button type="submit" className="btn primary">Simpan</button>
      </div>
    </form>
  );
}
