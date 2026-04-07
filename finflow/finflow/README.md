# FinFlow — Trésorerie personnelle

Application web de gestion financière personnelle orientée trésorerie datée.

## Démarrage rapide (Docker — recommandé)

### Prérequis
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Mac, Windows, Linux)
- C'est tout.

### 1. Cloner et démarrer

```bash
git clone <votre-repo> finflow
cd finflow

# (Optionnel) Personnaliser le secret JWT
cp .env.example .env
# Éditez .env si vous le souhaitez

# Démarrer toute l'application en une commande
docker compose up --build
```

L'application sera disponible sur :
- **Frontend** : http://localhost:3000
- **API** : http://localhost:3001/api/health

### 2. Compte de démonstration

Créé automatiquement au premier démarrage :
- **Courriel** : `demo@finflow.ca`
- **Mot de passe** : `demo1234`

### 3. Arrêter

```bash
docker compose down          # Arrêter (conserve les données)
docker compose down -v       # Arrêter + effacer la base de données
```

---

## Développement local (sans Docker)

### Prérequis
- Node.js 18+
- PostgreSQL 14+ en local (ou via Docker : `docker run -p 5432:5432 -e POSTGRES_PASSWORD=finflow_secret -e POSTGRES_USER=finflow -e POSTGRES_DB=finflow postgres:16-alpine`)

### Installation

```bash
# 1. Installer toutes les dépendances
npm install

# 2. Configurer l'environnement
cp .env.example .env
# Éditez .env avec votre DATABASE_URL

# 3. Créer les tables
npm run db:migrate

# 4. Charger les données de démonstration
npm run db:seed

# 5. Démarrer en mode développement (API + frontend en parallèle)
npm run dev
```

L'application sera disponible sur :
- **Frontend** : http://localhost:5173
- **API** : http://localhost:3001

---

## Structure du projet

```
finflow/
├── apps/
│   ├── api/                    # Backend Express + Prisma
│   │   ├── src/
│   │   │   ├── index.ts        # Point d'entrée
│   │   │   ├── middleware/     # Auth JWT
│   │   │   ├── routes/         # Routes API
│   │   │   └── services/       # Moteur de projection
│   │   └── prisma/
│   │       ├── schema.prisma   # Schéma de données
│   │       ├── migrations/     # Migrations SQL
│   │       └── seed.ts         # Données de démonstration
│   └── web/                    # Frontend React + Vite
│       └── src/
│           ├── components/     # Composants UI réutilisables
│           ├── lib/            # API client, store, utils
│           └── pages/          # Pages de l'application
└── packages/
    └── shared/                 # Types TypeScript partagés
```

## Routes API

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | /api/auth/connexion | Connexion |
| POST | /api/auth/inscription | Inscription |
| GET | /api/dashboard | Résumé + projection 30j |
| GET/POST | /api/accounts | Comptes |
| GET | /api/accounts/:id/projection | Projection d'un compte |
| GET/POST/PATCH/DELETE | /api/transactions | Transactions |
| GET/POST | /api/budgets | Budgets |
| GET/PATCH | /api/alerts | Alertes |
| GET/POST | /api/categories | Catégories |
| POST | /api/simulation/scenario | Simulation |

## Déploiement en production

### Variables d'environnement à changer

Dans `docker-compose.yml` ou via votre plateforme :

```env
JWT_SECRET=votre-secret-tres-long-et-aleatoire
POSTGRES_PASSWORD=mot-de-passe-fort
FRONTEND_URL=https://votre-domaine.com
```

### Déploiement sur VPS (ex: DigitalOcean, Hetzner)

```bash
# Sur votre serveur
git clone <repo> /opt/finflow
cd /opt/finflow
cp .env.example .env
# Éditez .env
docker compose up -d --build
```

### Déploiement sur Railway / Render

1. Connectez votre repo GitHub
2. Ajoutez un service PostgreSQL
3. Définissez les variables d'environnement
4. Déployez — Railway/Render détecte automatiquement le Dockerfile

---

## Technologies

| Couche | Technologie |
|--------|-------------|
| Frontend | React 18 + TypeScript + Vite |
| État serveur | TanStack Query |
| État local | Zustand |
| Routage | React Router v6 |
| Backend | Express + TypeScript |
| Base de données | PostgreSQL 16 |
| ORM | Prisma |
| Auth | JWT + bcrypt |
| Validation | Zod |
| Conteneurs | Docker + Nginx |
