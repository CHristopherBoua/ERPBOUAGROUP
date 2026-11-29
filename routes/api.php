<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AlertController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CrudController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\FileController;
use App\Http\Controllers\Api\FinanceController;
use App\Http\Controllers\Api\MonitoringController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\SelfServiceController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\WorkflowController;
use Illuminate\Support\Facades\Route;

/*
| Toutes les routes sont préfixées par /api. Authentification : jeton Sanctum
| (en-tête Authorization: Bearer <token>) obtenu via POST /api/auth/login.
*/

Route::get('/', fn () => ['app' => config('app.name'), 'version' => '1.0', 'statut' => 'ok']);

Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:20,1');

// Agent de métriques réseau (jeton d'agent, pas de compte utilisateur).
Route::post('monitoring/metrics', [MonitoringController::class, 'ingest'])->middleware('throttle:120,1');

Route::middleware(['auth:sanctum', 'active', 'throttle:api'])->group(function () {

    // ─── Compte connecté ─────────────────────────────────────────────
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::put('auth/profil', [AuthController::class, 'updateProfile']);
    Route::put('auth/mot-de-passe', [AuthController::class, 'changePassword']);
    Route::get('auth/sessions', [AuthController::class, 'sessions']);
    Route::delete('auth/sessions/{id}', [AuthController::class, 'revokeSession']);

    // ─── Transverse : recherche, notifications, alertes, self-service ─
    Route::get('recherche', SearchController::class);
    Route::get('bootstrap', [DashboardController::class, 'bootstrap']);

    Route::get('notifications', [NotificationController::class, 'index']);
    Route::post('notifications/lire-tout', [NotificationController::class, 'markAllRead']);
    Route::post('notifications/{id}/lire', [NotificationController::class, 'markRead']);
    Route::post('notifications/push', [NotificationController::class, 'subscribe']);
    Route::delete('notifications/push', [NotificationController::class, 'unsubscribe']);
    Route::post('notifications/test', [NotificationController::class, 'test']);

    Route::get('alertes', [AlertController::class, 'index']);
    Route::post('alertes/scanner', [AlertController::class, 'scan'])->middleware('module:admin,sysadmin');
    Route::post('alertes/{alerte}/acquitter', [AlertController::class, 'acknowledge']);

    Route::get('self-service', [SelfServiceController::class, 'summary']);
    Route::post('self-service/pointer', [SelfServiceController::class, 'pointer']);
    Route::post('self-service/conge', [SelfServiceController::class, 'demanderConge']);
    Route::post('self-service/ticket', [SelfServiceController::class, 'ouvrirTicket']);

    // Sous-utilisateurs : chaque compte principal gère ses délégués.
    Route::get('sous-utilisateurs', [UserController::class, 'subIndex']);
    Route::post('sous-utilisateurs', [UserController::class, 'subStore']);
    Route::put('sous-utilisateurs/{user}', [UserController::class, 'subUpdate']);
    Route::delete('sous-utilisateurs/{user}', [UserController::class, 'subDestroy']);

    // ─── Tableau de bord ─────────────────────────────────────────────
    Route::get('dashboard', [DashboardController::class, 'index'])->middleware('module:dashboard');

    // ─── Administration des comptes ──────────────────────────────────
    Route::middleware('module:admin')->group(function () {
        Route::get('utilisateurs', [UserController::class, 'index']);
        Route::post('utilisateurs', [UserController::class, 'store']);
        Route::put('utilisateurs/{user}', [UserController::class, 'update']);
        Route::delete('utilisateurs/{user}', [UserController::class, 'destroy']);
        Route::post('utilisateurs/{user}/revoquer', [UserController::class, 'revokeTokens']);
    });

    Route::get('parametres', [AdminController::class, 'parametres']);
    Route::middleware('module:admin')->group(function () {
        Route::put('parametres', [AdminController::class, 'enregistrerParametres']);
        Route::get('securite', [AdminController::class, 'securite']);
    });

    // ─── États financiers (calculés depuis les écritures) ───────────
    Route::middleware('module:finance')->prefix('finance')->group(function () {
        Route::get('grand-livre', [FinanceController::class, 'grandLivre']);
        Route::get('resultat', [FinanceController::class, 'resultat']);
        Route::get('bilan', [FinanceController::class, 'bilan']);
        Route::get('tresorerie', [FinanceController::class, 'tresorerie']);
    });

    // ─── Workflows métier ────────────────────────────────────────────
    Route::post('conges/{conge}/decision', [WorkflowController::class, 'decideConge'])->middleware('module:rh');

    Route::middleware('module:support_it')->group(function () {
        Route::get('tickets/{ticket}/detail', [WorkflowController::class, 'ticketShow']);
        Route::post('tickets/{ticket}/commentaires', [WorkflowController::class, 'ticketComment']);
        Route::post('tickets/{ticket}/assigner', [WorkflowController::class, 'ticketAssign']);
        Route::get('techniciens', [WorkflowController::class, 'techniciens']);
        Route::post('noeuds-reseau/{noeud}/verifier', [WorkflowController::class, 'noeudVerifier']);
        Route::post('noeuds-reseau/{noeud}/jeton', [WorkflowController::class, 'noeudToken'])->middleware('module:sysadmin');
    });

    Route::post('contrats/{contrat}/statut', [WorkflowController::class, 'contratStatut'])->middleware('module:juridique');

    Route::middleware('module:secretariat,commercial')->group(function () {
        Route::get('campagnes/{campagne}/apercu', [WorkflowController::class, 'campagneApercu']);
        Route::post('campagnes/{campagne}/test', [WorkflowController::class, 'campagneTest']);
        Route::post('campagnes/{campagne}/envoyer', [WorkflowController::class, 'campagneEnvoyer']);
    });

    // ─── Stockage & fichiers ─────────────────────────────────────────
    Route::middleware('module:stockage')->prefix('stockage')->group(function () {
        Route::get('/', [FileController::class, 'browse']);
        Route::get('stats', [FileController::class, 'stats']);
        Route::post('dossiers', [FileController::class, 'createFolder']);
        Route::put('dossiers/{dossier}', [FileController::class, 'renameFolder']);
        Route::delete('dossiers/{dossier}', [FileController::class, 'deleteFolder']);
        Route::post('fichiers', [FileController::class, 'upload'])->middleware('throttle:60,1');
        Route::put('fichiers/{fichier}', [FileController::class, 'update']);
        Route::get('fichiers/{id}/telecharger', [FileController::class, 'download']);
        Route::delete('fichiers/{fichier}', [FileController::class, 'destroy']);
        Route::post('fichiers/{id}/restaurer', [FileController::class, 'restore']);
        Route::delete('fichiers/{id}/definitif', [FileController::class, 'forceDelete']);
    });

    // ─── Surveillance & audit ────────────────────────────────────────
    Route::middleware('module:support_it,sysadmin')->prefix('monitoring')->group(function () {
        Route::get('trafic', [MonitoringController::class, 'traffic']);
        Route::get('reseau', [MonitoringController::class, 'network']);
        Route::get('sante', [MonitoringController::class, 'health']);
        Route::get('journaux', [MonitoringController::class, 'logs']);
    });

    // ─── Data analyse ────────────────────────────────────────────────
    Route::middleware('module:analytics,dashboard')->prefix('analytics')->group(function () {
        Route::get('synthese', [AnalyticsController::class, 'overview']);
        Route::get('catalogue', [AnalyticsController::class, 'catalog']);
        Route::post('explorer', [AnalyticsController::class, 'explore'])->middleware('module:analytics');
    });

    // ─── CRUD générique (config/erp.php) ─────────────────────────────
    foreach (config('erp.resources') as $key => $def) {
        $write = implode(',', array_merge([$def['module']], $def['also'] ?? []));
        $read = implode(',', array_filter(array_merge([$def['module']], $def['also'] ?? [], [$def['read_module'] ?? null])));

        Route::get($key, [CrudController::class, 'index'])->defaults('resource', $key)->middleware("module:{$read}");
        Route::get("{$key}/export", [CrudController::class, 'export'])->defaults('resource', $key)->middleware("module:{$read}");
        Route::get("{$key}/{id}", [CrudController::class, 'show'])->defaults('resource', $key)->whereNumber('id')->middleware("module:{$read}");
        Route::post($key, [CrudController::class, 'store'])->defaults('resource', $key)->middleware("module:{$write}");
        Route::put("{$key}/{id}", [CrudController::class, 'update'])->defaults('resource', $key)->whereNumber('id')->middleware("module:{$write}");
        Route::delete("{$key}/{id}", [CrudController::class, 'destroy'])->defaults('resource', $key)->whereNumber('id')->middleware("module:{$write}");
    }
});
