// =====================================================================
// TeamUp - Lapis 1: Frontend (React + Vite)
// Halaman utama: daftar tim yang membuka rekrutmen + detail pengajuan.
// Jalankan: npm run dev  ->  http://localhost:5173
// =====================================================================
import { useEffect, useState } from 'react';
import { api } from './api.js';
import TeamForm from './components/TeamForm.jsx';
import TeamList from './components/TeamList.jsx';
import ApplicationPanel from './components/ApplicationPanel.jsx';

export default function App() {
  const [users, setUsers] = useState([]);
  const [competitions, setCompetitions] = useState([]);
  const [teams, setTeams] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(1); // simulasi "masuk sebagai"
  const [editingTeam, setEditingTeam] = useState(null);  // tim yang sedang diubah
  const [showForm, setShowForm] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [filter, setFilter] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'ok' | 'error', text }

  const notify = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const loadTeams = () => api.teams().then(setTeams).catch((e) => notify('error', e.message));

  useEffect(() => {
    api.users().then(setUsers);
    api.competitions().then(setCompetitions);
    loadTeams();
  }, []);

  // CREATE & UPDATE tim
  const handleSaveTeam = async (data) => {
    try {
      if (editingTeam) {
        await api.updateTeam(editingTeam.id, data);
        notify('ok', 'Tim berhasil diperbarui.');
      } else {
        await api.createTeam({ ...data, ketua_id: currentUserId });
        notify('ok', 'Tim berhasil dibuat.');
      }
      setShowForm(false);
      setEditingTeam(null);
      loadTeams();
    } catch (e) {
      notify('error', e.message);
    }
  };

  // DELETE tim
  const handleDeleteTeam = async (team) => {
    if (!confirm(`Hapus tim "${team.nama_tim}"? Semua pengajuan ikut terhapus.`)) return;
    try {
      await api.deleteTeam(team.id);
      if (selectedTeamId === team.id) setSelectedTeamId(null);
      notify('ok', 'Tim berhasil dihapus.');
      loadTeams();
    } catch (e) {
      notify('error', e.message);
    }
  };

  const visibleTeams = filter
    ? teams.filter((t) => String(t.competition_id) === filter)
    : teams;
  const selectedTeam = teams.find((t) => t.id === selectedTeamId);
  const currentUser = users.find((u) => u.id === currentUserId);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">TU</span>
          <div>
            <h1>TeamUp</h1>
            <p>Cari partner lomba & PKM sesama mahasiswa ITS</p>
          </div>
        </div>
        <label className="as-user">
          Masuk sebagai
          <select value={currentUserId} onChange={(e) => setCurrentUserId(Number(e.target.value))}>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.nama}</option>
            ))}
          </select>
        </label>
      </header>

      {notice && <div className={`notice ${notice.type}`}>{notice.text}</div>}

      <main className="layout">
        <section className="col">
          <div className="toolbar">
            <h2>Tim yang Membuka Rekrutmen</h2>
            <div className="toolbar-actions">
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">Semua kompetisi</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>{c.nama}</option>
                ))}
              </select>
              <button
                className="btn primary"
                onClick={() => { setEditingTeam(null); setShowForm(true); }}
              >
                + Buat Tim
              </button>
            </div>
          </div>

          {showForm && (
            <TeamForm
              competitions={competitions}
              initial={editingTeam}
              ketuaName={editingTeam ? editingTeam.nama_ketua : currentUser?.nama}
              onSave={handleSaveTeam}
              onCancel={() => { setShowForm(false); setEditingTeam(null); }}
            />
          )}

          <TeamList
            teams={visibleTeams}
            currentUserId={currentUserId}
            selectedTeamId={selectedTeamId}
            onSelect={(t) => setSelectedTeamId(t.id)}
            onEdit={(t) => { setEditingTeam(t); setShowForm(true); }}
            onDelete={handleDeleteTeam}
          />
        </section>

        <aside className="col side">
          {selectedTeam ? (
            <ApplicationPanel
              key={selectedTeam.id}
              team={selectedTeam}
              currentUserId={currentUserId}
              notify={notify}
              onChanged={loadTeams}
            />
          ) : (
            <div className="empty">Pilih satu tim untuk melihat dan mengirim pengajuan.</div>
          )}
        </aside>
      </main>
    </div>
  );
}
