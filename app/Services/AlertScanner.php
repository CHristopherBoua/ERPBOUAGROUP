<?php

namespace App\Services;

use Carbon\Carbon;
use App\Models\Alerte;
use App\Models\Budget;
use App\Models\Conge;
use App\Models\Contrat;
use App\Models\Declaration;
use App\Models\Equipement;
use App\Models\Facture;
use App\Models\Fichier;
use App\Models\Litige;
use App\Models\Livraison;
use App\Models\Maintenance;
use App\Models\NoeudReseau;
use App\Models\NoteFrais;
use App\Models\Produit;
use App\Models\RequestLog;
use App\Models\Ticket;

/**
 * Centre d'alertes : détecte les problèmes avant qu'ils n'arrivent.
 * Exécuté toutes les 15 minutes par le planificateur (erp:scan-alertes).
 * Une alerte qui n'est plus détectée passe automatiquement en « résolue ».
 */
class AlertScanner
{
    private array $vues = [];

    public function run(): array
    {
        $this->vues = [];

        // Finance : factures échues non payées
        Facture::with('client')->whereIn('statut', ['envoyee', 'partiellement_payee', 'en_retard'])
            ->whereDate('echeance', '<', now())->where('solde_restant', '>', 0)->get()
            ->each(fn ($f) => $this->raise("facture-retard-{$f->id}", 'finance', 'critique',
                "Facture {$f->numero} en retard",
                "{$f->client?->nom} — solde ".number_format($f->solde_restant, 0, ',', ' ')." {$f->devise}, échue le {$f->echeance}",
                '/finance/facturation/clients'));

        // Finance : budgets engagés au-delà de 90 % / dépassés
        Budget::with('filiale')->get()->each(function ($b) {
            $ref = $b->budget_revise ?: $b->budget_initial;
            if ($ref <= 0) {
                return;
            }
            $taux = $b->engage / $ref * 100;
            if ($taux >= 90) {
                $this->raise("budget-{$b->id}", 'finance', $taux >= 100 ? 'critique' : 'attention',
                    ($taux >= 100 ? 'Budget dépassé : ' : 'Budget presque consommé : ').$b->poste,
                    round($taux).' % engagé — '.$b->filiale?->nom, '/finance/budgets');
            }
        });

        // Commercial : stock bas
        Produit::where('actif', true)->whereColumn('stock', '<=', 'seuil_alerte')->get()
            ->each(fn ($p) => $this->raise("stock-{$p->id}", 'commercial', $p->stock <= 0 ? 'critique' : 'attention',
                "Stock bas : {$p->nom}", "Reste {$p->stock} {$p->unite} (seuil {$p->seuil_alerte})", '/commercial/catalogue/produits'));

        // RH : demandes de congé en attente depuis plus de 3 jours
        $n = Conge::where('statut', 'en_attente')->whereDate('date_demande', '<=', now()->subDays(3))->count();
        if ($n > 0) {
            $this->raise('conges-attente', 'rh', 'attention', "{$n} demande(s) de congé en attente", 'Sans réponse depuis plus de 3 jours', '/rh/conges');
        }

        // RH / Finance : déclarations sociales et fiscales (échéance proche ou dépassée)
        Declaration::whereIn('statut', ['a_soumettre', 'en_retard'])->whereDate('echeance', '<=', now()->addDays(7))->get()
            ->each(function ($d) {
                $retard = Carbon::parse($d->echeance)->isPast();
                $this->raise("declaration-{$d->id}", 'rh', $retard ? 'critique' : 'attention',
                    ($retard ? 'Déclaration en retard : ' : 'Déclaration à soumettre : ')."{$d->type} {$d->periode}",
                    number_format($d->montant, 0, ',', ' ')." FCFA — échéance le {$d->echeance}", '/rh/paie/declarations');
            });

        // Commercial : livraisons dont la date prévue est dépassée
        Livraison::whereIn('statut', ['en_attente', 'en_cours', 'retard'])->whereDate('date_prevue', '<', now())->get()
            ->each(fn ($l) => $this->raise("livraison-{$l->id}", 'commercial', 'attention', "Livraison en retard : {$l->numero}",
                "Prévue le {$l->date_prevue} — {$l->destination}", '/commercial/catalogue/livraisons'));

        // Finance : notes de frais en attente de validation depuis plus de 5 jours
        $nf = NoteFrais::where('statut', 'en_attente')->whereDate('date', '<=', now()->subDays(5))->count();
        if ($nf > 0) {
            $this->raise('notes-frais-attente', 'finance', 'info', "{$nf} note(s) de frais en attente de validation", 'Depuis plus de 5 jours', '/finance/facturation/frais');
        }

        // Juridique : contrats arrivant à échéance (préavis) ou expirés
        Contrat::whereIn('statut', ['actif', 'signature'])->whereNotNull('date_fin')->get()->each(function ($c) {
            $jours = $c->jours_restants;
            if ($jours < 0) {
                $this->raise("contrat-expire-{$c->id}", 'juridique', 'critique', "Contrat expiré : {$c->titre}", "{$c->reference} — {$c->partie}", '/juridique/contrats');
            } elseif ($jours <= max($c->preavis_jours, 30)) {
                $this->raise("contrat-echeance-{$c->id}", 'juridique', $jours <= 15 ? 'critique' : 'attention',
                    "Contrat à échéance dans {$jours} j : {$c->titre}",
                    ($c->renouvellement_auto ? 'Renouvellement automatique' : 'Pas de renouvellement automatique')." — préavis {$c->preavis_jours} j",
                    '/juridique/contrats');
            }
        });

        // Juridique : audiences dans les 7 jours
        Litige::whereNotIn('statut', ['clos'])->whereBetween('prochaine_audience', [now()->toDateString(), now()->addDays(7)->toDateString()])->get()
            ->each(fn ($l) => $this->raise("audience-{$l->id}", 'juridique', 'attention', "Audience le {$l->prochaine_audience} : {$l->titre}", $l->juridiction, '/juridique/litiges'));

        // Support IT : SLA dépassés et tickets critiques
        Ticket::whereNotIn('statut', ['resolu', 'ferme'])->where('echeance_sla', '<', now())->get()
            ->each(fn ($t) => $this->raise("sla-{$t->id}", 'support_it', 'critique', "SLA dépassé : {$t->reference}", $t->titre, '/support/tickets'));

        // Support IT : équipements réseau hors ligne / ressources saturées
        NoeudReseau::where('surveille', true)->get()->each(function ($n) {
            if ($n->statut === 'hors_ligne') {
                $this->raise("noeud-off-{$n->id}", 'support_it', 'critique', "{$n->nom} injoignable", "{$n->ip} — {$n->emplacement}", '/support/reseau');
            }
            foreach (['cpu' => 'CPU', 'ram' => 'Mémoire', 'disque' => 'Disque'] as $k => $label) {
                if ($n->{$k} !== null && $n->{$k} >= 85) {
                    $this->raise("noeud-{$k}-{$n->id}", 'support_it', $n->{$k} >= 95 ? 'critique' : 'attention',
                        "{$label} à {$n->{$k}} % sur {$n->nom}", $n->ip, '/support/reseau');
                }
            }
        });

        // Support IT : garanties qui expirent sous 30 jours, maintenances en retard
        Equipement::whereIn('statut', ['en_service', 'en_maintenance'])->whereBetween('garantie_fin', [now()->toDateString(), now()->addDays(30)->toDateString()])->get()
            ->each(fn ($e) => $this->raise("garantie-{$e->id}", 'support_it', 'info', "Garantie expirant : {$e->nom}", "Fin le {$e->garantie_fin}", '/support/parc'));
        Maintenance::where('statut', 'planifiee')->whereDate('date_prevue', '<', now())->get()
            ->each(fn ($m) => $this->raise("maintenance-{$m->id}", 'support_it', 'attention', "Maintenance en retard : {$m->titre}", "Prévue le {$m->date_prevue}", '/support/maintenance'));

        // Sécurité : pic d'erreurs serveur ou de tentatives refusées sur la dernière heure
        $erreurs = RequestLog::where('created_at', '>=', now()->subHour())->where('status', '>=', 500)->count();
        if ($erreurs >= 10) {
            $this->raise('api-erreurs-5xx', 'sysadmin', 'critique', "{$erreurs} erreurs serveur sur la dernière heure", 'Consultez les journaux système', '/support/surveillance');
        }
        $refus = RequestLog::where('created_at', '>=', now()->subHour())->whereIn('status', [401, 403, 429])
            ->selectRaw('ip, count(*) as n')->groupBy('ip')->having('n', '>=', 30)->get();
        foreach ($refus as $r) {
            $this->raise("ip-suspecte-{$r->ip}", 'sysadmin', 'critique', "Activité suspecte depuis {$r->ip}", "{$r->n} requêtes refusées en 1 h", '/support/surveillance');
        }

        // Stockage : quota
        $used = (int) Fichier::sum('taille');
        $quota = config('erp.storage_quota');
        if ($quota > 0 && $used / $quota >= 0.85) {
            $this->raise('stockage-quota', 'stockage', 'attention', 'Espace de stockage presque plein', round($used / $quota * 100).' % utilisé', '/stockage/fichiers');
        }

        // Clôture automatique de ce qui n'est plus détecté.
        $resolues = Alerte::whereIn('statut', ['ouverte', 'acquittee'])->whereNotIn('cle', $this->vues)
            ->update(['statut' => 'resolue', 'resolue_at' => now()]);

        return ['actives' => count($this->vues), 'resolues' => $resolues];
    }

    private function raise(string $cle, string $module, string $niveau, string $titre, ?string $message, ?string $lien): void
    {
        $this->vues[] = $cle;
        $alerte = Alerte::firstOrNew(['cle' => $cle]);
        $nouvelle = ! $alerte->exists || $alerte->statut === 'resolue';

        $alerte->fill([
            'module' => $module,
            'niveau' => $niveau,
            'titre' => $titre,
            'message' => $message,
            'lien' => $lien,
            'derniere_detection' => now(),
        ]);
        if ($nouvelle) {
            $alerte->statut = 'ouverte';
            $alerte->resolue_at = null;
        }
        $alerte->save();

        // Une alerte critique nouvellement apparue est poussée aux responsables du module.
        if ($nouvelle && $niveau === 'critique') {
            Notifier::toModule($module, $titre, $message, 'critique', $lien);
        }
    }
}
