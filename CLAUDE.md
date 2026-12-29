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
| `brand-guardian` | Identité de marque : nom, logo, charte, ton de l'appli | Travail sur l'identité demandé ; ses idées sont des PROPOSITIONS |
| `ux-researcher` | Parcours, navigation, heuristiques | Analyse avant une refonte ; ses idées sont des PROPOSITIONS |
| `designer-parcours` | Teste l'appli en vrai utilisateur (nouveau joueur, patron d'entreprise virtuelle, membre de l'équipe, designer de livrée) sans voir le code, puis cherche les causes dans le code et propose correctifs et améliorations à `ux-researcher` et `ui-designer`, puis (étape 3) challenge leurs avis et cherche ce qu'ils ont raté | Quand un parcours change, pour savoir si l'appli est logique pour ses utilisateurs, ou pour contester les avis de `ux-researcher` et `ui-designer` sur un travail d'interface (étape 3) ; ses idées sont des PROPOSITIONS |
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

## Revue de l'équipe (demande de Charles, 9 décembre 2026)

Charles veut que les agents interviennent **avant** qu'il voie le travail, comme une équipe de collègues.

1. **Avant chaque push et avant la réponse finale à Charles**, en plus du gardien, lancer l'expert du domaine touché (au moins un) :
   - Rust (`diamond/fonctionnalites`, `diamond/launcher`) → `rust-refactoring-specialist` et `code-reviewer` ;
   - coquille, mises à jour, installeur, plugin, HUD → `desktop-app-engineer` ;
   - interface (`app/`) → `accessibility-auditor` et `ui-designer` (si un parcours change : `designer-parcours` d'abord, en trois lancements séparés — étape 1 sans le code, empreinte notée ; étape 2 après `sha256sum -c` ; étape 3 après les avis de `ux-researcher` et `ui-designer` — ; ses propositions sont transmises à `ux-researcher` (sens, mots) et `ui-designer` (présentation) pour avis, puis `designer-parcours` étape 3 challenge ces avis ; l'étape 3 sert aussi à contester leurs avis sur tout autre travail d'interface ; en cas de désaccord, les avis et les objections sont présentés à Charles sans trancher).
2. **Si un agent trouve un défaut** dans ce qui vient d'être fait (bug, oubli, idée mal partie) : le corriger tout de suite avec la méthode `minimal-change-engineer`, relancer les tests et le gardien. Les agents de relecture ne modifient pas le code eux-mêmes : ils signalent, la session corrige.
3. **Limite** : les agents ne réécrivent jamais une décision VALIDÉE ni ne sortent de la demande. Une meilleure idée hors demande devient une PROPOSITION dans la réponse, jamais un changement.
4. **Transparence** : la réponse à Charles contient une section courte « Revue de l'équipe » : quels agents ont relu, ce qu'ils ont signalé, ce qui a été réécrit et pourquoi (« on était parti de X, l'agent Y a montré Z, on a réécrit en W »), leurs propositions, et le verdict du gardien.
5. **Conseil** : quand Charles demande un avis (« qu'est-ce que tu me conseilles ? »), demander à l'expert concerné les options, leurs avantages et inconvénients et une recommandation, et la présenter comme son avis.
6. **Quota** : Charles rationne son quota. Petit changement → gardien + un expert. Gros lot ou version publiée → les experts de tous les domaines touchés.
