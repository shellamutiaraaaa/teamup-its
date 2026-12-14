// Menampilkan daftar tim (READ) beserta tombol ubah dan hapus
export default function TeamList({ teams, currentUserId, selectedTeamId, onSelect, onEdit, onDelete }) {
  if (teams.length === 0) return <div className="empty">Belum ada tim.</div>;

  return (
    <div className="team-list">
      {teams.map((t) => {
        const isLeader = t.ketua_id === currentUserId;
        return (
          <article
            key={t.id}
            className={`card team ${selectedTeamId === t.id ? 'selected' : ''}`}
            onClick={() => onSelect(t)}
          >
            <div className="team-head">
              <h3>{t.nama_tim}</h3>
              <span className={`badge ${t.status_rekrutmen.toLowerCase()}`}>{t.status_rekrutmen}</span>
            </div>
            <p className="muted">{t.nama_lomba} · {t.kategori} · deadline {t.deadline}</p>
            <p><b>Dicari:</b> {t.kebutuhan}</p>
            <div className="team-foot">
              <span>Ketua: {t.nama_ketua}</span>
              <span>Anggota diterima: {t.jumlah_diterima}/{t.kuota}</span>
            </div>
            {isLeader && (
              <div className="actions" onClick={(e) => e.stopPropagation()}>
                <button className="btn small" onClick={() => onEdit(t)}>Ubah</button>
                <button className="btn small danger" onClick={() => onDelete(t)}>Hapus</button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
