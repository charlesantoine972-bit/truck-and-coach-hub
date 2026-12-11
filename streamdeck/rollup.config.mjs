// Assemble le plugin en un seul fichier (bin/plugin.js), comme le modèle officiel d'Elgato.
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import nodeResolve from '@rollup/plugin-node-resolve';
import { ecrire } from './outils/manifeste.mjs';

const dossier = 'fr.truckcoachhub.telecommande.sdPlugin';
export default {
  input: 'src/plugin.mjs',
  output: { file: `${dossier}/bin/plugin.js`, format: 'esm', sourcemap: false },
  plugins: [
    { name: 'manifeste', buildStart: () => ecrire() },
    json(),
    nodeResolve({ browser: false, exportConditions: ['node'], preferBuiltins: true }),
    commonjs(),
  ],
};
