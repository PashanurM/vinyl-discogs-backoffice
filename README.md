# Backoffice Vinyle + Discogs

Petit backoffice Strapi 5 (TypeScript + PostgreSQL) pour gerer des vinyles et les pousser sur Discogs.

Idee simple : une fiche catalogue n'est pas un exemplaire en stock. Le listing Discogs est a part. Chaque action marketplace est loggee. Discogs tourne en mock par defaut, donc pas besoin de token pour tester.

## Architecture

```
Admin Strapi / HTTP
        │
        ▼
Custom endpoints  ─────────────────────────────┐
        │                                      │
        ▼                                      ▼
 VinylWorkflow                             REST Strapi
        │
        ├── tenant scope
        ├── SKU VIN-000001 (backend only)
        ├── MarketplaceSyncEvent
        └── DiscogsConnector  mock | api
```

| Concept | Modele | Role |
| --- | --- | --- |
| Client | `Tenant` | Isolation |
| Catalogue | `Product` | La fiche vinyle |
| Stock | `SellableUnit` | L'exemplaire (SKU, prix, etat) |
| Annonce | `ChannelListing` | Id Discogs |
| Logs | `MarketplaceSyncEvent` | Ce qui s'est passe |

Le connecteur Discogs ne touche pas la base. C'est le workflow qui ecrit. Si un jour on ajoute un autre canal, on branche un autre connecteur.

## Pre-requis

- Node.js 20, 22 ou 24
- PostgreSQL 14+ (16/18 recommandes) **ou** Docker Compose
- npm 6+

PostgreSQL 14+ en local, ou Docker Compose si tu n'as pas Postgres sous la main.

## Installation

```bash
cp .env.example .env
# renseigner DATABASE_* et SEED_ADMIN_PASSWORD, conserver les secrets uniques
```

Creer la base si elle n'existe pas :

```bash
psql -U postgres -h 127.0.0.1 -c "CREATE DATABASE vinyl_backoffice;"
```

Avec Docker :

```bash
docker compose up -d
```

Installer et lancer :

```bash
npm install
npm test
npm run develop
```

Parcours automatique (Strapi doit deja tourner) :

```bash
npm run demo
```

Le script PowerShell utilise `Invoke-RestMethod` (fiable sous Windows). Les `POST` curl du README doivent etre lances dans **cmd.exe**, ou avec un fichier JSON (`--data-binary "@payload.json"`), car PowerShell casse les quotes JSON de `curl.exe`.

## Vinyl Desk (admin UI)

Apres login, un menu **Vinyl Desk** apparait a gauche.

- Sidebar ouvrable / fermable
- Dark / light (icone soleil-lune en haut a droite)
- Boutons **Create**, **Edit**, **Delete**
- Badges de statut en pillule (`published`, `sold`, `active`, ...)

Au premier demarrage, le bootstrap cree :

- un admin `admin@vinyl-backoffice.local` / `ChangeMeAdmin123!` (surchargeable via `.env`)
- un tenant `Demo Records` (`demo-records`)
- une fiche `Daft Punk — Discovery` **sans** `discogsReleaseId`
- une unite vendable `VIN-000001`

Admin Strapi : [http://localhost:1337/admin](http://localhost:1337/admin)

Les lectures REST (`GET`) des modeles metier et les endpoints Discogs sont ouverts pour le parcours de demo. Les `POST`/`PUT`/`DELETE` CRUD restent proteges par l'admin Strapi.

## Parcours de test (12 etapes)

Les commandes ci-dessous utilisent `curl.exe -g` sous Windows (desactive le globbing sur `[filters]`).

### 1. Creer un tenant

Deja seede. Verification :

```bash
curl.exe -g -s "http://localhost:1337/api/tenants?filters[slug][$eq]=demo-records"
```

Noter le `documentId` du tenant (`TENANT_ID`).

Creation manuelle possible dans Admin > Tenant.

### 2. Creer une fiche vinyle

Deja seedee. Verification :

```bash
curl.exe -g -s "http://localhost:1337/api/products?populate=tenant"
```

Noter le `documentId` du produit (`PRODUCT_ID`).

### 3. Rechercher une release Discogs (mock)

```bash
curl.exe -g -s "http://localhost:1337/api/discogs/search?tenantId=TENANT_ID&q=Daft%20Punk"
```

Le mock retourne notamment :

- artiste `Daft Punk`, titre `Discovery`, annee `2001`, pays `France`, format `2xLP`, label `Virgin`, release id `123456`

### 4. Associer la release a la fiche

```bash
curl.exe -g -s -X POST "http://localhost:1337/api/products/PRODUCT_ID/attach-discogs-release" ^
  -H "Content-Type: application/json" ^
  -d "{\"releaseId\":\"123456\",\"tenantId\":\"TENANT_ID\"}"
```

Les champs vides de la fiche sont enrichis. `discogsReleaseId` et `discogsMasterId` sont poses.

### 5. Creer une unite vendable

Deja seedee (`VIN-000001`). Le SKU n'est **jamais** saisi : il est genere cote backend (`VIN-000001`, `VIN-000002`, ...).

```bash
curl.exe -g -s "http://localhost:1337/api/sellable-units?populate[product]=true&populate[tenant]=true"
```

Noter le `documentId` (`UNIT_ID`).

Pour en creer une autre : Admin > Sellable Unit. Laisser le SKU vide, renseigner tenant, product, prix, etats disque/pochette.

### 6. Verifier la completude Discogs

```bash
curl.exe -g -s -X POST "http://localhost:1337/api/sellable-units/UNIT_ID/check-discogs-completeness" ^
  -H "Content-Type: application/json" ^
  -d "{\"tenantId\":\"TENANT_ID\"}"
```

Bloque si la release n'est pas attachee, si le prix est <= 0, si l'unite n'est pas `available`, ou si le tenant est inactif.

### 7-8. Publier l'unite sur Discogs (mock)

```bash
curl.exe -g -s -X POST "http://localhost:1337/api/sellable-units/UNIT_ID/publish-discogs" ^
  -H "Content-Type: application/json" ^
  -d "{\"tenantId\":\"TENANT_ID\"}"
```

Le mock de `VIN-000001` retourne :

- `externalListingId` : `discogs-listing-0001`
- `externalUrl` : `https://www.discogs.com/sell/item/discogs-listing-0001`

Un `ChannelListing` est cree ou mis a jour.

### 9. Journaliser

Les actions `search_release`, `check_completeness`, `publish_listing` et `mark_local_out_of_stock` sont persistées dans `MarketplaceSyncEvent`.

```bash
curl.exe -g -s "http://localhost:1337/api/marketplace-sync-events?sort=occurredAt:desc&populate=*"
```

Consultable aussi dans Admin > Marketplace Sync Event.

### 10-12. Simuler une vente Discogs

```bash
curl.exe -g -s -X POST "http://localhost:1337/api/sellable-units/UNIT_ID/simulate-discogs-sale" ^
  -H "Content-Type: application/json" ^
  -d "{\"tenantId\":\"TENANT_ID\"}"
```

L'unite passe en `sold` (quantite 0 pour un exemplaire unique). L'evenement `mark_local_out_of_stock` est journalise.

## API

| Methode | Chemin | Role |
| --- | --- | --- |
| `GET` | `/api/discogs/search?tenantId=&q=` | Recherche de releases |
| `POST` | `/api/products/:id/attach-discogs-release` | Association release → fiche |
| `POST` | `/api/sellable-units/:id/check-discogs-completeness` | Validation de completude |
| `POST` | `/api/sellable-units/:id/publish-discogs` | Publication listing |
| `POST` | `/api/sellable-units/:id/simulate-discogs-sale` | Simulation de vente |
| `GET` | `/api/tenants` `/api/products` `/api/sellable-units` `/api/channel-listings` `/api/marketplace-sync-events` | Lecture des donnees |

Le `:id` accepte le `documentId` Strapi 5 (recommande) ou l'id numerique interne.

Body JSON accepte `{ "releaseId": "123456", "tenantId": "..." }` ou `{ "data": { ... } }`.

## Modele de donnees

- **Tenant** : `name`, `slug`, `status` (`active` / `inactive`)
- **Product** : tenant, `productType=vinyl`, titre, artiste, description, label, annee, pays, format, barcode / catalog number, `discogsReleaseId`, `discogsMasterId`
- **SellableUnit** : tenant, product, SKU `VIN-000001`, prix, devise `EUR`, etat disque, etat pochette, commentaire, statut (`available`, `reserved`, `sold`, `out_of_stock`, `archived`), quantite, localisation interne
- **ChannelListing** : tenant, sellable unit, canal `discogs`, `externalListingId`, `externalUrl`, statut, prix publie, date de synchro, dernier message d'erreur
- **MarketplaceSyncEvent** : tenant, canal, action, statut, relations optionnelles, message, payload technique, date

Tous les objets metier portent un tenant. Les endpoints Discogs exigent un tenant actif et rejettent un `tenantId` qui ne correspond pas a la ressource.

## Connecteur Discogs

Interface unique :

- `searchReleases(query)`
- `getRelease(releaseId)`
- `validateListingPayload(unit)`
- `publishListing(unit)`
- `markLocalSoldOrOutOfStock(unit)`

Mode mock par defaut, **aucun appel reseau**. Mode API reel si `DISCOGS_TOKEN` est present et `DISCOGS_MODE` n'est pas force a `mock`.

## Tests

```bash
npm test
```

Couverture :

- generation de SKU
- validation de completude
- connecteur mock + choix mock/api

## Pourquoi comme ca

- Pas de draft/publish sur ces modeles : ce n'est pas un CMS.
- Le SKU est pose au create (middleware + lifecycle). On ignore ce que le client envoie.
- Completude : on bloque si le release Discogs / prix / etat manque. Annee, label, format = warning seulement.
- Un echec de publish est quand meme logge.
- Token Discogs uniquement via `.env`.

## Hors scope

Fnac, Amazon, Stripe, commandes, livraison, email, CMS, multi-role avance, UI admin custom complete, workers, S3, regles de prix avancees, fiscalite, documents.
