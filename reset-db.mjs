// Menghapus teamup.db agar data awal dibuat ulang saat server dijalankan lagi.
import { rmSync } from 'node:fs';
rmSync('teamup.db', { force: true });
console.log('teamup.db dihapus. Jalankan "npm start" untuk membuat ulang data awal.');
