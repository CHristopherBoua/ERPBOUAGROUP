# BOUA Group ERP — API Laravel

API REST (Laravel 13 + Sanctum + MySQL) consommée par le frontend Next.js situé à la racine du dépôt.

## Démarrage local

```bash
cd backend
composer install
cp .env.example .env          # puis renseigner DB_*, ERP_ADMIN_PASSWORD…
php artisan key:generate
php artisan migrate --seed
php artisan serve             # http://localhost:8000
php artisan queue:work        # envoi des campagnes de mailing
php artisan schedule:work     # alertes (15 min) + surveillance réseau (5 min)
```

Frontend : `NEXT_PUBLIC_API_URL=http://localhost:8000` dans `.env.local` à la racine, puis `pnpm dev`.

## Déploiement sur Laravel Cloud

1. **New application** → dépôt GitHub `ERPBOUAGROUP`, branche `main`.
   Le code Laravel est dans le sous-dossier `backend/` : indiquez-le comme répertoire racine de l'application
   (ou séparez `backend/` dans son propre dépôt si votre offre ne propose pas ce réglage).
2. **Resources → Database → MySQL** : attachez une base MySQL à l'environnement. Laravel Cloud injecte
   automatiquement `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`.
3. **Resources → Object storage** (bucket) : attachez-le et définissez `FILESYSTEM_DISK` sur le disque créé
   pour que les fichiers du gestionnaire de fichiers soient conservés entre les déploiements.
4. **Environment variables** : `APP_ENV=production`, `APP_DEBUG=false`, `APP_TIMEZONE=Africa/Abidjan`,
   `FRONTEND_URL=https://<votre-frontend>.vercel.app`, `ERP_ADMIN_EMAIL`, `ERP_ADMIN_PASSWORD`,
   `MAIL_MAILER` + identifiants SMTP (mailing), `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` (voir `php artisan erp:vapid`).
5. **Deploy commands** : `php artisan migrate --force` (et une seule fois `php artisan db:seed --force`
   pour importer les données initiales et créer le compte administrateur).
6. **Scheduler** : activez-le (alertes, vérification réseau, purge des journaux).
   **Queue worker** : activez un worker `database` pour l'envoi des e-mails.
7. Côté Vercel : `NEXT_PUBLIC_API_URL=https://<votre-app>.laravel.cloud`, puis redéployez le frontend.

## Architecture

| Élément | Emplacement |
|---|---|
| Modules, rôles, ressources CRUD | `config/erp.php` |
| CRUD générique (liste, filtres, recherche, export CSV/Excel) | `app/Http/Controllers/Api/CrudController.php` |
| Workflows (congés, tickets, contrats, mailing, réseau) | `app/Http/Controllers/Api/WorkflowController.php` |
| Recherche globale Ctrl+K | `SearchController` → `GET /api/recherche?q=` |
| Centre d'alertes | `app/Services/AlertScanner.php` (`php artisan erp:scan-alertes`) |
| Notifications in-app + push | `app/Services/Notifier.php` |
| Audit & trafic | `audit_logs` (trait `Auditable`), `request_logs` (middleware `LogApiRequest`) |
| Surveillance réseau | `noeuds_reseau` + `POST /api/monitoring/metrics` (jeton d'agent) |
| Sous-utilisateurs | `users.parent_id`, droits ⊂ compte parent, lecture seule, expiration |

Les clés JSON sont en camelCase côté API (middleware `ConvertCase`) et en snake_case en base.

### Permissions

Chaque route est protégée par `auth:sanctum` + `module:<nom>`. Les modules de chaque rôle sont définis dans
`config/erp.php` ; un administrateur peut personnaliser la liste par utilisateur. Un compte en lecture seule
ne peut exécuter aucune requête d'écriture.
