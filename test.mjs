import test from 'node:test';
import assert from 'node:assert/strict';
process.env.TEST_DB = ':memory:';
const {
  handle
} = await import('./server.mjs');
const {
  date,
  run
} = await import('./database.mjs');
const state = id => handle(id, 'GET', 'state');
const post = (u, p, b) => handle(u, 'POST', p, b);
const put = (u, p, b) => handle(u, 'PUT', p, b);
const del = (u, p) => handle(u, 'DELETE', p);
const data = {
  name: 'Tes',
  needs: 'Riset',
  capacity: 3,
  cid: 1,
  opened: 1,
  deadline: date(2)
};
const apply = {
  type: 'apply',
  tid: 1,
  message: 'Riset pasar'
};
const accept = {
  status: 'Diterima'
};
const reg = {
  cid: 1,
  tid: 1,
  contact: 'tim@example.org'
};
test('CRUD tim dan validasi masukan', () => {
  assert.throws(() => post(1, 'teams', {
    ...data,
    name: ' '
  }));
  assert.throws(() => post(1, 'teams', {
    ...data,
    capacity: 6
  }));
  const id = post(1, 'teams', data).teams.at(-1).id;
  const p = 'teams/' + id;
  assert.throws(() => put(2, p, data));
  assert.equal(put(1, p, {
    ...data,
    name: 'Baru',
    opened: 0
  }).teams.at(-1).state, 'Closed');
  assert.throws(() => post(3, 'applications', {
    ...apply,
    tid: id
  }));
  assert.ok(!del(1, p).teams.some(t => t.id === id));
});
test('BR01–05, BR11: duplikasi, hak ketua, kuota dan pembatalan', () => {
  const id = post(1, 'applications', apply).applications.at(-1).id;
  const p = 'applications/' + id;
  assert.throws(() => post(1, 'applications', apply));
  assert.throws(() => put(1, p, accept));
  const other = post(3, 'applications', apply).applications.at(-1).id;
  assert.equal(put(2, p, accept).teams[0].state, 'Full');
  assert.throws(() => put(2, 'applications/' + other, accept));
  assert.throws(() => del(1, p));
  del(3, 'applications/' + other);
});
test('BR06–08, BR12: batas waktu, syarat, duplikasi dan jalur resmi', () => {
  assert.throws(() => post(1, 'registrations', {
    ...reg,
    tid: null
  }));
  assert.throws(() => post(3, 'registrations', {
    ...reg,
    cid: 2,
    tid: 2
  }));
  assert.throws(() => post(2, 'registrations', {
    ...reg,
    contact: 'bukan email'
  }));
  post(2, 'registrations', reg);
  assert.equal(state(1).registrations.length, 1);
  assert.throws(() => post(2, 'registrations', reg));
  assert.throws(() => del(2, 'teams/1'));
  run("UPDATE competitions SET deadline='2020-01-01' WHERE id=4");
  assert.throws(() => post(5, 'registrations', {
    ...reg,
    cid: 4,
    tid: null
  }));
});
test('BR09–10: verifikasi, moderasi, hak penyelenggara', () => {
  const c = state(8).competitions.find(c => c.id === 11);
  assert.throws(() => post(13, 'competitions', c));
  assert.throws(() => put(9, 'competitions/11', c));
  assert.ok(!state(1).competitions.some(x => x.id === 11));
  put(14, 'approval/11');
  assert.ok(state(1).competitions.some(x => x.id === 11));
  assert.equal(put(8, 'competitions/11', {
    ...c,
    title: 'Judul baru'
  }).competitions.find(x => x.id === 11).approved, 0);
  del(8, 'competitions/11');
});
test('Undangan hanya bisa diterima oleh penerima', () => {
  const id = post(4, 'applications', {
    ...apply,
    tid: 3,
    type: 'invite',
    uid: 1
  }).applications.at(-1).id;
  assert.throws(() => put(4, 'applications/' + id, accept));
  assert.ok(put(1, 'applications/' + id, accept).teams.find(t => t.id === 3).people.includes(1));
});
