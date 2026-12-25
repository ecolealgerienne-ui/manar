# Architecture

## Vue d'ensemble

Next.js (App Router, TypeScript, Tailwind) · PostgreSQL + Prisma · API Claude avec recherche et lecture web côté serveur.

```
Recherche → formulation déjà connue ? → sujet existant (aucun appel IA)
          → compréhension (titre canonique, catégorie, sensibilité)
          → recherche web (sources) → rédaction structurée → fiche en cache
```

| Dossier | Rôle |
|---|---|
| `src/app` | Pages et routes d'API |
| `src/components` | Composants d'interface |
| `src/lib/ai` | Appels au modèle, extraction des sources, format des fiches |
| `src/lib/topics.ts` | Cache, quotas, génération en arrière-plan |
| `src/lib/auth` | Mots de passe (scrypt) et sessions |
| `src/data/categories.ts` | Catégories et idées de recherche |
| `prisma` | Modèle de données, migrations, amorçage |

## Modèle de données

- `Topic` : un sujet unique (type, catégorie, sensibilité), relié à `TopicAlias` (formulations connues), `Source`, `Research` (notes standard ou approfondies) et `Sheet` (une par niveau).
- `User`, `Session`, `SavedTopic`, `TopicProgress` (consultée, lue, apprise, dernier niveau), `SearchHistory`.
- `Category` : arbre. Ajouter une catégorie = ajouter une ligne, sans changer le code.
- `GenerationJob` (verrou : une génération par sujet), `UsageEvent` (quotas).

## Fiabilité : ce qui est garanti et ce qui ne l'est pas

Garanti par le code :
- les liens affichés viennent des résultats des outils web, jamais du texte du modèle ;
- une référence vers une source inexistante est retirée ;
- sans source consultée, aucune fiche n'est publiée.

**Non garanti** : que chaque phrase soit exacte et réellement soutenue par la source citée. La consigne l'exige, mais aucune
vérification automatique n'est faite. Une relecture des sujets sensibles reste recommandée, et il manque un bouton de signalement.

## Services externes, coûts et limites

Un seul service : l'API Anthropic (modèle, recherche web, lecture de pages). Pas de fournisseur cartographique en phase 1.

Ordres de grandeur **estimés, non mesurés**, avec `claude-opus-5-6` (4 $ / 20 $ par million de jetons, recherches web facturées en plus) :

| Génération | Recherches / pages lues (maximum) | Coût estimé |
|---|---|---|
| Fiche 2 ou 10 min (recherche partagée) | 6 / 3 | environ 0,30 à 1 $ |
| Fiche 30 min | 14 / 8 | environ 1,50 à 4 $ |

Chaque appel journalise sa consommation (`[ia] …`) : mesurez sur quelques sujets avant d'ouvrir le site.

Maîtrise des coûts : cache par sujet et par niveau, alias de recherche, génération à la demande, quotas quotidiens
(`QUOTA_*`). Pour réduire la facture, changer `CULTURA_MODEL` pour un modèle moins cher et comparer la qualité.

Limites connues :
- la génération tourne dans le processus Node : il faut un serveur persistant (pas de fonctions « serverless ») ; un redémarrage interrompt la tâche, qui peut être relancée ;
- sans `TRUST_PROXY=1`, tous les visiteurs anonymes partagent le même quota ;
- pas de réinitialisation de mot de passe ni de vérification d'e-mail (il faut un service d'envoi) ;
- pas de photographies ni de cartes : les illustrations se limitent aux schémas en étapes, chronologies et encadrés ;
- une fiche en cache n'est pas actualisée automatiquement (les dates de référence sont affichées) ;
- la CSP autorise les scripts en ligne (thème, Next.js) ; une CSP à nonce serait plus stricte ;
- l'outil `prisma` (CLI) a des alertes `npm audit` sur des dépendances non utilisées par l'application en service.

## Phases suivantes

| Phase | Ajouts | Ce qui est déjà prêt |
|---|---|---|
| 2 — Géographie | Atlas (GeoJSON Natural Earth + MapLibre ou SVG), table `Country`, jeux | `TopicKind.COUNTRY` |
| 3 — Frises | Table `Event` (dates, régions), liens vers les fiches | `keyDates` avec année numérique dans chaque fiche |
| 4 — Apprentissage | Culture du jour (tâche planifiée), quiz et flashcards dérivés des fiches, répétition espacée, collections, notes, statistiques | `keyPoints`, `keyDates`, `TopicProgress` |
| 5 — Optimisation | File de tâches, signalement d'erreurs, actualisation des fiches, audit de sécurité | `GenerationJob` |
