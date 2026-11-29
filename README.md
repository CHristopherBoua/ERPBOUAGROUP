# BOUA Group ERP

Application **Laravel 13 unique** : l'API (Sanctum + MySQL) et les écrans (React via Inertia) sont
servis par la même application. Elle se déploie aussi bien sur **cPanel** que sur **Laravel Cloud**.

```
app/, config/, database/, routes/api.php   → API REST (/api/...)
resources/js/pages/<chemin>/page.tsx       → écran /<chemin> (route créée automatiquement)
resources/js/components, resources/js/lib  → interface React partagée
resources/views/app.blade.php              → page HTML racine
```

## Développement local

Prérequis : PHP 8.3+, Composer, Node.js 20+, MySQL 8.

```bash
composer install
npm install
cp .env.example .env            # renseigner DB_*, ERP_ADMIN_PASSWORD…
php artisan key:generate
php artisan migrate --seed
npm run build                   # ou « npm run dev » pour le rechargement à chaud
php artisan serve               # http://localhost:8000
```

Tâches de fond en local : `php artisan schedule:work` (alertes, réseau) et `php artisan queue:work` (mailing).

## Déploiement sur cPanel (hébergement mutualisé)

1. **PHP 8.3 ou plus** (MultiPHP Manager) avec les extensions `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`,
   `curl`, `bcmath`, `intl`.
2. **Base MySQL** : créez la base et l'utilisateur (MySQL® Databases), notez les identifiants.
3. **Compiler les écrans en local** : `npm ci && npm run build` → dossier `public/build/` (Node.js n'est pas
   nécessaire sur le serveur).
4. **Envoyer les fichiers** (Gestionnaire de fichiers, FTP ou Git™ Version Control) dans un dossier hors de
   `public_html`, par ex. `~/boua-erp`, **y compris `public/build/`**.
5. **Racine du domaine** : faites pointer le domaine / sous-domaine vers `~/boua-erp/public`
   (Domains → Document Root). Si ce n'est pas possible pour le domaine principal, copiez le contenu de
   `public/` dans `public_html` et adaptez les deux chemins `__DIR__.'/../'` de `public_html/index.php`.
6. **Installer et initialiser** (Terminal cPanel ou SSH) :
   ```bash
   cd ~/boua-erp
   composer install --no-dev --optimize-autoloader
   cp .env.example .env && nano .env      # APP_ENV=production, APP_DEBUG=false, APP_URL, DB_*, MAIL_*
   php artisan key:generate
   php artisan migrate --force
   php artisan db:seed --force            # une seule fois : données initiales + compte administrateur
   php artisan erp:vapid                  # clés des notifications push → à copier dans .env
   php artisan optimize
   ```
   Sans accès SSH : installez `vendor/` en local (`composer install --no-dev`) et envoyez-le avec le reste.
7. **Tâches Cron** (Cron Jobs, toutes les minutes) :
   ```
   * * * * * cd ~/boua-erp && php artisan schedule:run >> /dev/null 2>&1
   * * * * * cd ~/boua-erp && php artisan queue:work --stop-when-empty --max-time=55 >> /dev/null 2>&1
   ```
8. **HTTPS** via AutoSSL (obligatoire pour l'installation en application et les notifications push).
9. **Téléversements** : augmentez `upload_max_filesize` et `post_max_size` (MultiPHP INI Editor), par ex. 64M.

> Sur certains hébergements mutualisés les connexions sortantes sont bloquées : le test automatique des
> équipements réseau peut alors échouer (les métriques envoyées par l'agent continuent de fonctionner).

## Déploiement sur Laravel Cloud

1. **New application** → dépôt GitHub `ERPBOUAGROUP` (l'application est à la racine du dépôt).
2. **Build commands** : `composer install --no-dev --optimize-autoloader`, `npm ci`, `npm run build`.
3. **Deploy commands** : `php artisan migrate --force` (et une seule fois `php artisan db:seed --force`).
4. **Resources** : attachez une base **MySQL** (les variables `DB_*` sont injectées) et un **bucket**
   d'Object storage, puis `FILESYSTEM_DISK` sur ce disque pour conserver les fichiers entre déploiements.
5. **Environment** : `APP_ENV=production`, `APP_DEBUG=false`, `ERP_ADMIN_EMAIL`, `ERP_ADMIN_PASSWORD`,
   `MAIL_*`, `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`.
6. Activez le **Scheduler** et un **Queue worker**.

## Architecture

| Élément | Emplacement |
|---|---|
| Modules, rôles, ressources CRUD | `config/erp.php` |
| CRUD générique (liste, filtres, recherche, export CSV/Excel) | `app/Http/Controllers/Api/CrudController.php` |
| Workflows (congés, tickets, contrats, mailing, réseau) | `app/Http/Controllers/Api/WorkflowController.php` |
| Recherche globale Ctrl+K | `GET /api/recherche?q=` |
| Centre d'alertes | `app/Services/AlertScanner.php` (`php artisan erp:scan-alertes`) |
| Notifications in-app + push | `app/Services/Notifier.php`, `public/sw.js` |
| Audit & trafic | tables `audit_logs` et `request_logs` |
| Routes des écrans | `routes/web.php` (générées depuis `resources/js/pages`) |
| Compatibilité du code React | `resources/js/shims/` (`next/link`, `next/navigation`, `next/image` → Inertia) |

Les clés JSON de l'API sont en camelCase (middleware `ConvertCase`), la base en snake_case.
Chaque route API est protégée par `auth:sanctum` + `module:<nom>` ; les modules de chaque rôle sont définis
dans `config/erp.php`.
