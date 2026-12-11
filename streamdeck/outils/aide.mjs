// Construit le programme d'aide (aide/, Rust) et le copie dans le plugin : bin/tch-touches.exe.
// CRT statique : aucune DLL Visual C++ à installer chez le joueur. CARGO_TARGET_DIR est respecté s'il est défini.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOSSIER } from './manifeste.mjs';

if (process.platform !== 'win32') { console.error('Le programme d\'aide se construit sous Windows.'); process.exit(1); }
const aide = join(dirname(fileURLToPath(import.meta.url)), '..', 'aide');
const cible = process.env.CARGO_TARGET_DIR || join(aide, 'target');
execFileSync('cargo', ['build', '--release', '--target-dir', cible], {
  cwd: aide, stdio: 'inherit',
  env: { ...process.env, RUSTFLAGS: [process.env.RUSTFLAGS, '-C target-feature=+crt-static'].filter(Boolean).join(' ') },
});
mkdirSync(join(DOSSIER, 'bin'), { recursive: true });
copyFileSync(join(cible, 'release', 'tch-touches.exe'), join(DOSSIER, 'bin', 'tch-touches.exe'));
console.log('Programme d\'aide prêt : bin/tch-touches.exe');
