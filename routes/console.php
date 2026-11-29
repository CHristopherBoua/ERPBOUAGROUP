<?php

use App\Models\NoeudReseau;
use App\Services\AlertScanner;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use Minishlink\WebPush\VAPID;

Artisan::command('erp:scan-alertes', function (AlertScanner $scanner) {
    $r = $scanner->run();
    $this->info("Alertes actives : {$r['actives']} · résolues automatiquement : {$r['resolues']}");
})->purpose("Analyse les données de l'ERP et met à jour le centre d'alertes");

Artisan::command('erp:verifier-reseau', function () {
    NoeudReseau::where('surveille', true)->each(function (NoeudReseau $n) {
        $this->line(str_pad($n->nom, 30).' '.$n->verifier());
    });
})->purpose('Teste la joignabilité des équipements réseau surveillés');

Artisan::command('erp:vapid', function () {
    $keys = VAPID::createVapidKeys();
    $this->info('Ajoutez ces variables à votre environnement (Laravel Cloud > Environment) :');
    $this->line('VAPID_PUBLIC_KEY='.$keys['publicKey']);
    $this->line('VAPID_PRIVATE_KEY='.$keys['privateKey']);
})->purpose('Génère les clés VAPID des notifications push');

// ─── Planification (activer le « Scheduler » sur Laravel Cloud) ──────
Schedule::command('erp:verifier-reseau')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('erp:scan-alertes')->everyFifteenMinutes()->withoutOverlapping();
Schedule::command('model:prune')->daily();
Schedule::command('sanctum:prune-expired --hours=24')->daily();
