const { spawn } = require('child_process');
const path = require('path');

const katalog = path.join(__dirname, '..');
const opcje = { cwd: katalog, stdio: 'inherit', shell: true };

const procesy = [
  spawn('node --watch backend/server.js', opcje),
  spawn('npm --prefix client run dev', opcje),
];

let konczy = false;
function zakoncz(kod) {
  if (konczy) return;
  konczy = true;
  for (const p of procesy) if (p.exitCode === null) p.kill();
  process.exit(kod ?? 0);
}

for (const p of procesy) p.on('exit', (kod) => zakoncz(kod));
process.on('SIGINT', () => zakoncz(0));
process.on('SIGTERM', () => zakoncz(0));
