# Brief de référence — Truck & Coach Hub Diamond

Créé le 8 décembre 2026. Ce brief **ne remplace pas** les documents existants : il les ordonne et sépare clairement ce qui est validé, ce qui est demandé et ce qui n'est que proposé.

La demande de Charles passe avant tout. `diamond/TABLEAU-DE-BORD.md` reste la référence de travail ; ce brief n'ajoute aucune règle, il en résume les décisions. Si deux sources se contredisent (ce brief, le tableau de bord, `REFERENTIEL-UI.md`, `REFONTE-INTERFACE.md`, `CONTRAT-NOYAU.md`), demander à Charles.

Trois statuts, jamais mélangés :

- **VALIDÉ** : décidé ou approuvé par Charles. Ne se modifie **que sur sa demande explicite**, même pour une « amélioration ».
- **DEMANDÉ** : demandé par Charles, à faire ou à vérifier. La liste détaillée est dans `diamond/TABLEAU-DE-BORD.md`.
- **PROPOSITION** : idée d'un agent ou de Claude. Jamais appliquée sans accord ; ajoutée au tableau de bord comme proposition si Charles le souhaite.

---

## 1. VALIDÉ — produit et organisation

- Diamond = édition **Tauri / Rust** de Truck & Coach Hub, dans ce dépôt `truck-and-coach-hub` depuis la 1.1.4 (7 décembre 2026), branche `main`.
- Les versions officielle et bêta (Electron) vivent dans `telemetrie-entreprise`, **qui ne se modifie pas depuis ici** sauf demande de Charles. `app/` n'est plus partagée : une correction faite ici ne s'y reporte que sur demande.
- Diamond ne garde **aucune base technique commune** avec l'ancienne version.
- Noyau et socle d'interface : **jamais** de dépendance à ETS2 / ATS (export futur vers d'autres applis, par exemple la gestion de mods Farming Simulator). Ne rendre générique que ce qui est déjà commun.
- Publication d'une version **seulement sur demande de Charles** (étiquette `vX.Y.Z-diamond.N`).
- Un lot = un commit poussé, avec `cargo test --workspace` (dans `diamond/`) et `npm test` (racine) verts.

## 2. VALIDÉ — interface

- `REFERENTIEL-UI.md` fait foi entièrement (Fluent 2, HIG, Material 3, heuristiques de Nielsen, WCAG 2.2 AA, RGAA, Opquast), avec l'identité propre de l'appli.
- Maquette de refonte validée le 27 novembre 2026 (`REFONTE-INTERFACE.md`) : tokens de couleur (fond neutre façon Windows, accent orange **réservé aux actions**), typographie Mona Sans, données réelles uniquement, une page = une question.
- **Espace Entreprise gelé** : Vue d'ensemble, Feuille de route, Flotte & chauffeurs, Garages, Finances, Suivi de flotte. Ni déplacement ni réorganisation ; seulement des corrections demandées.
- Principes de la refonte 1.1 : un espace = un contexte ; activer à un endroit, régler à un autre ; tuiles Outil / Mode ; info non bloquante ; infos de conduite dans le HUD et le Suivi de flotte.
- Contrat du pont interface ↔ noyau : `CONTRAT-NOYAU.md` ; toute fonction ajoutée y est documentée.

## 3. DEMANDÉ

- Plugin de jeu 100 % Rust, propre à Diamond (prévu en 1.2.0).
Voir `diamond/TABLEAU-DE-BORD.md`, sections « Prochaines tâches » et « État complet ». **Toute demande absente du tableau y est ajoutée avant de coder** (Pourquoi / Comment / Où, date), avec « faisable maintenant » ou ses prérequis.

## 4. PROPOSITIONS

Les propositions des agents (UI Designer, UX Researcher, Accessibility Auditor…) sont présentées à Charles comme des propositions, jamais appliquées d'office. Celles qu'il retient entrent dans le tableau de bord.

## 5. Méthode (détail dans CLAUDE.md)

1. Lire ce brief et le tableau de bord ; classer la demande.
2. Faire **seulement** ce qui est demandé (agent `minimal-change-engineer` en cas de doute sur le périmètre).
3. Vérifier après chaque modification : tests, captures avant / après de l'interface (`.claude/outils/captures_avant_apres.py`), contrastes si l'interface change.
4. Contrôle par l'agent distinct `gardien-brief-app` avant chaque commit.
5. Dire clairement à Charles ce qui n'a pas pu être vérifié (vrai jeu, pont Rust, PC Windows).
