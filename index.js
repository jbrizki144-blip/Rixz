// Entry point ESM untuk Kios Panel / Node.js.
// Server utama tetap dijalankan melalui CommonJS agar kompatibel dengan dependensi lama.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('./server.cjs');
