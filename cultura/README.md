# CULTURA

Plateforme de culture générale : une recherche IA produit des fiches sourcées, en 2, 10 ou 30 minutes.
**Cette version couvre la phase 1 du cahier des charges.** Voir [docs/architecture.md](docs/architecture.md).

## Démarrer

Prérequis : Node.js ≥ 22.13 et PostgreSQL 16 (ou Docker).

```bash
cp .env.example .env          # puis renseigner ANTHROPIC_API_KEY
docker compose up -d db
npm ci
npx prisma generate
npm run db:migrate
npm run db:seed               # catégories
npm run dev                   # http://localhost:3000
```

Production : `npm run build` puis `npm start`, ou tout en conteneurs avec `docker compose --profile app up --build`.
Derrière HTTPS, mettre `COOKIE_SECURE=1`. L'image Docker n'a pas encore été construite ni testée.

## La clé API

- Créez-la sur https://platform.claude.com et placez-la dans `.env` (`ANTHROPIC_API_KEY`). Elle ne quitte jamais le serveur.
- La recherche web doit être activée pour l'organisation dans la console.
- Le modèle par défaut (`claude-opus-5-6`) exige une conservation des données de 30 jours (indisponible en « zero data retention »).
- En cas de refus par les filtres de sécurité, l'API reprend automatiquement avec un modèle de repli.
- Sans clé, le site fonctionne, mais aucune nouvelle fiche n'est créée. Aucun contenu n'est simulé.

## Essai réel (facturé)

Après les étapes de démarrage, avec la clé dans `.env` :

```bash
npm run essai -- "Marie Curie" 2 10
```

Le script génère les fiches avec la vraie API, affiche les sources à contrôler et les jetons consommés.

## Vérifier

```bash
npm run typecheck
npm test                      # tests unitaires
npm run build
createdb cultura_test         # base jetable : elle est vidée par le test
DATABASE_URL=postgresql://…/cultura_test npm run db:migrate && DATABASE_URL=postgresql://…/cultura_test npm run db:seed
TEST_DATABASE_URL=postgresql://…/cultura_test npm run test:e2e
```

Le test de bout en bout nécessite Chromium (`npx playwright install chromium`). Il utilise un **faux service IA local** :
il valide le parcours, pas la qualité des fiches ni l'acceptation des requêtes par la vraie API.
