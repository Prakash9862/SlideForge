# SlideForge — Dossier technique détaillé (état du code)

> **Document de transmission technique** destiné au créateur du projet.
>
> * Aucun rappel fonctionnel
> * Aucune vision produit
> * Aucun élément pédagogique
>
> Ce document décrit **exclusivement l’état réel du code**, les **décisions d’architecture prises**, leur **implémentation concrète**, et les **garanties techniques obtenues**.

---

## 1. État général du dépôt

Le dépôt est actuellement dans un état **stable, cohérent et industrialisable**.

* Branche : `main`
* État : `main === origin/main`
* Aucun travail en cours non committé
* Historique Git propre (Conventional Commits respectés)

Le dépôt est **apte à être repris immédiatement** par un autre contributeur senior sans phase de nettoyage préalable.

---

## 2. Tooling & règles globales (verrouillées)

### Gestion du monorepo

* **pnpm**

  * workspaces déclarés
  * dépendances correctement hoistées
  * lockfile cohérent

* **Turbo**

  * pipelines déclarés explicitement
  * aucune tâche fantôme
  * cache local fonctionnel

### Qualité et garde-fous

* **TypeScript**

  * mode strict activé
  * aucune erreur `tsc`

* **ESLint**

  * configuration partagée (`packages/eslint-config`)
  * zéro warning toléré

* **Prettier**

  * formatage homogène
  * exécuté automatiquement via Husky

* **Husky + commitlint**

  * commits bloqués hors Conventional Commits

➡️ Toute dérive de qualité est stoppée **avant entrée dans l’historique Git**.

---

## 3. Organisation des workspaces

### Structure

```
apps/web                → API / point d’entrée HTTP
packages/core           → logique métier + accès DB
packages/contracts      → schémas et types partagés
packages/eslint-config  → règles ESLint
packages/tsconfig       → configurations TS
services/worker         → génération PPTX
```

### Principes appliqués

* `packages/core` : **aucune dépendance à l’environnement**
* `apps/web` et `services/worker` : **responsables de l’injection infra**
* `contracts` : **source unique de vérité des schémas**

---

## 4. Décision structurante : élimination du singleton DB

### Problème initial identifié

* import implicite d’un `db` global
* dépendance cachée entre modules
* impossibilité de tester proprement
* couplage fort à l’environnement

### Décision

**Suppression totale de tout singleton DB**.

Aucun module de `packages/core` n’exporte ni n’importe une instance de DB.

### Implémentation

```ts
export function createDb(databaseUrl: string): DbClient
```

* `DbClient` est le seul type autorisé pour l’accès DB
* création de l’instance uniquement dans :

  * `apps/web`
  * `services/worker`

### Conséquences garanties

* testabilité complète du core
* instanciation multi-environnements possible
* aucune dépendance implicite
* compatibilité CI / tests d’intégration

---

## 5. Repositories : refactor et normalisation

### Règle universelle

Tous les repositories respectent la signature suivante :

```ts
function repoFn(conn: DbClient, ...args)
```

### Interdictions explicites

* aucun import de `db`
* aucun accès global
* aucun effet de bord hors DB

### `presentations.repo.ts`

* CRUD complet
* opérations atomiques
* retour contrôlé (`null` si absence)
* typage strict

### `exports.repo.ts`

* implémentation d’une **queue DB**
* statuts explicites : `queued | running | done | failed`
* verrouillage via condition sur status (`queued → running` uniquement)
* mises à jour atomiques

➡️ Les repositories sont **purs, déterministes et orchestrables**.

---

## 6. Schéma DB & ORM

### Stack

* PostgreSQL
* Drizzle ORM

### État des migrations

* `drizzle.config.ts` valide
* journal de migrations présent
* migrations appliquées et vérifiées

Commande validée :

```bash
pnpm -w exec drizzle-kit migrate \
  --config packages/core/drizzle.config.ts
```

### Schéma actuel

* `users`
* `presentations`
* `exports`

Le schéma est **cohérent avec les besoins actuels du code**, sans sur-modélisation.

---

## 7. Tests

### Infrastructure

* **Vitest**
* exécution via Turbo
* DB réelle dédiée aux tests

### Helpers

* `getTestDb()`
* injection explicite de `DATABASE_URL / TEST_DATABASE_URL`

### État

* tests encore partiels
* architecture de test finalisée

➡️ Le manque est **quantitatif**, pas structurel.

---

## 8. Worker PPTX

* service isolé
* responsabilité unique : génération PPTX
* dépendance `pptxgenjs` maîtrisée
* compatibilité ESM / CJS réglée

Le worker n’est **pas encore connecté** à la queue DB (choix volontaire, fondations d’abord).

---

## 9. CI locale

Les commandes suivantes passent sans erreur :

```bash
pnpm -w typecheck
pnpm -w test
pnpm -w format
```

Le dépôt est **CI-ready** sans modification.

---

## 10. Travaux techniques restants (sans ambiguïté)

1. API `POST /api/exports`
2. Orchestration worker ↔ DB
3. Tests transactionnels (rollback / truncate)
4. Gestion du stockage des artefacts

Aucune dette technique bloquante identifiée à ce stade.

---

## 11. Conclusion technique

* socle **solide et industrialisable**
* décisions d’architecture explicites et implémentées
* aucune magie
* aucune dépendance cachée

Le projet est **au point exact** où l’exécution produit peut démarrer sans risque de refactor structurel ultérieur.

