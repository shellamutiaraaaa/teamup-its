// Semua komunikasi frontend -> backend lewat fetch ke port 3000
const BASE = 'http://localhost:3000';

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  // Bila backend menolak (400/403/404/409), lempar pesan agar tampil di layar
  if (!res.ok) throw new Error(data.pesan || 'Terjadi kesalahan.');
  return data;
}

export const api = {
  users: () => request('/users'),
  competitions: () => request('/competitions'),

  teams: () => request('/teams'),
  createTeam: (data) => request('/teams', { method: 'POST', body: data }),
  updateTeam: (id, data) => request(`/teams/${id}`, { method: 'PUT', body: data }),
  deleteTeam: (id) => request(`/teams/${id}`, { method: 'DELETE' }),

  applications: (teamId) => request(`/teams/${teamId}/applications`),
  apply: (data) => request('/applications', { method: 'POST', body: data }),
  updateApplication: (id, data) => request(`/applications/${id}`, { method: 'PUT', body: data }),
  decide: (id, status, actingUserId) =>
    request(`/applications/${id}/status`, {
      method: 'PUT',
      body: { status, acting_user_id: actingUserId },
    }),
  deleteApplication: (id) => request(`/applications/${id}`, { method: 'DELETE' }),
};
