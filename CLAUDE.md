# Truck & Coach Hub Diamond — règles de travail

Avant toute action dans ce dépôt :

1. **Lire `BRIEF.md`**, puis `diamond/TABLEAU-DE-BORD.md` (ses règles s'appliquent toutes). Les statuts VALIDÉ / DEMANDÉ / PROPOSITION ne se mélangent jamais.
2. **Ne rien modifier de VALIDÉ sans demande explicite de Charles**, même pour une amélioration. Une idée = une PROPOSITION, présentée comme telle.
3. **Demande ambiguë ou contraire au brief : demander** avant de coder.
4. Répondre à Charles en français.

## Agents (`.claude/agents/`)

| Agent | Rôle | Quand |
|---|---|---|
| `ui-designer` | Composants, tokens, cohérence visuelle selon `REFERENTIEL-UI.md` | Conception ou correction d'écran demandée |
| `ux-researcher` | Parcours, navigation, heuristiques | Analyse avant une refonte ; ses idées sont des PROPOSITIONS |
| `desktop-app-engineer` | Tauri 2, pont interface ↔ Rust, packaging Windows | Coquille, launcher, mises à jour, plugin |
| `rust-refactoring-specialist` | Rangement des crates sans changer le comportement | Noyau / socle génériques |
| `minimal-change-engineer` | Le plus petit diff qui répond à la demande | Toute correction ; arbitre du périmètre |
| `code-reviewer` | Relecture : correction, sécurité, maintenabilité | Avant commit, sur le diff |
| `accessibility-auditor` | WCAG 2.2 AA / RGAA | Dès que l'interface change |
| `evidence-collector` | Preuves par captures, rien d'affirmé sans preuve | Vérification d'un écran |
| `gardien-brief-app` | **Contrôle distinct** : conformité au brief, changements non demandés | **Après chaque lot, avant commit** |

## Cycle d'une modification

1. Classer la demande ; si elle manque au tableau de bord, l'y ajouter d'abord.
2. Noter le commit de départ (`git rev-parse HEAD`).
3. Modifier uniquement ce qui est demandé.
4. Vérifier : `npm test` (racine), `cargo test --workspace` (dans `diamond/`), et si l'interface change `python3 .claude/outils/captures_avant_apres.py <commit de départ> . --sortie verif/` puis `node tools/contrastes.mjs`.
5. Lancer `gardien-brief-app` (demande, commit de départ). Verdict CONFORME / NON CONFORME / NON VÉRIFIABLE.
6. Commit, cocher le tableau de bord avec le commit, et dire à Charles ce qui n'a pas pu être vérifié (vrai jeu, pont Rust, Windows).
