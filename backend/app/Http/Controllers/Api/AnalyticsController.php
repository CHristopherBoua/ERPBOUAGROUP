<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appel;
use App\Models\Client;
use App\Models\Conge;
use App\Models\Contrat;
use App\Models\Employe;
use App\Models\Facture;
use App\Models\Opportunite;
use App\Models\Ticket;
use App\Models\Transaction;
use App\Support\Num;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Data Analyse : indicateurs consolidés et explorateur de données.
 * L'explorateur n'accepte que des dimensions / mesures déclarées ci-dessous
 * (aucun SQL libre), ce qui le rend sûr à exposer.
 */
class AnalyticsController extends Controller
{
    private function datasets(): array
    {
        $filiale = ['label' => 'Filiale', 'sql' => 'filiales.nom', 'join' => 'filiales'];
        $mois = fn (string $col) => ['label' => 'Mois', 'sql' => "DATE_FORMAT({$col}, '%Y-%m')"];

        return [
            'factures' => [
                'label' => 'Factures', 'table' => 'factures', 'module' => 'finance', 'date' => 'factures.date',
                'dimensions' => ['filiale' => $filiale, 'statut' => ['label' => 'Statut', 'sql' => 'factures.statut'],
                    'mois' => $mois('factures.date'), 'client' => ['label' => 'Client', 'sql' => 'clients.nom', 'join' => 'clients']],
                'mesures' => ['nombre' => ['label' => 'Nombre', 'sql' => 'COUNT(*)'], 'ttc' => ['label' => 'Montant TTC', 'sql' => 'SUM(factures.montant_ttc)'],
                    'impaye' => ['label' => 'Solde impayé', 'sql' => 'SUM(factures.solde_restant)']],
            ],
            'transactions' => [
                'label' => 'Écritures comptables', 'table' => 'transactions', 'module' => 'finance', 'date' => 'transactions.date',
                'dimensions' => ['filiale' => $filiale, 'journal' => ['label' => 'Journal', 'sql' => 'transactions.journal'],
                    'mois' => $mois('transactions.date'), 'compte' => ['label' => 'Compte', 'sql' => 'transactions.compte']],
                'mesures' => ['nombre' => ['label' => 'Nombre', 'sql' => 'COUNT(*)'], 'debit' => ['label' => 'Débit', 'sql' => 'SUM(transactions.debit)'],
                    'credit' => ['label' => 'Crédit', 'sql' => 'SUM(transactions.credit)'], 'solde' => ['label' => 'Solde (crédit − débit)', 'sql' => 'SUM(transactions.credit - transactions.debit)']],
            ],
            'employes' => [
                'label' => 'Effectifs', 'table' => 'employes', 'module' => 'rh', 'date' => 'employes.date_embauche',
                'dimensions' => ['filiale' => $filiale, 'departement' => ['label' => 'Département', 'sql' => 'employes.departement'],
                    'statut' => ['label' => 'Statut', 'sql' => 'employes.statut'], 'contrat' => ['label' => 'Type de contrat', 'sql' => 'employes.type_contrat'],
                    'annee_embauche' => ['label' => "Année d'embauche", 'sql' => 'YEAR(employes.date_embauche)']],
                'mesures' => ['nombre' => ['label' => 'Effectif', 'sql' => 'COUNT(*)'], 'masse' => ['label' => 'Masse salariale', 'sql' => 'SUM(employes.salaire)'],
                    'salaire_moyen' => ['label' => 'Salaire moyen', 'sql' => 'ROUND(AVG(employes.salaire))']],
            ],
            'opportunites' => [
                'label' => 'Pipeline commercial', 'table' => 'opportunites', 'module' => 'commercial', 'date' => 'opportunites.date_creation',
                'dimensions' => ['filiale' => $filiale, 'etape' => ['label' => 'Étape', 'sql' => 'opportunites.etape'],
                    'commercial' => ['label' => 'Commercial', 'sql' => 'opportunites.commercial'], 'mois' => $mois('opportunites.date_creation')],
                'mesures' => ['nombre' => ['label' => 'Nombre', 'sql' => 'COUNT(*)'], 'valeur' => ['label' => 'Valeur', 'sql' => 'SUM(opportunites.valeur)'],
                    'pondere' => ['label' => 'Valeur pondérée', 'sql' => 'SUM(opportunites.valeur * opportunites.probabilite / 100)']],
            ],
            'clients' => [
                'label' => 'Contacts CRM', 'table' => 'clients', 'module' => 'commercial', 'date' => 'clients.date_creation',
                'dimensions' => ['filiale' => $filiale, 'type' => ['label' => 'Type', 'sql' => 'clients.type'], 'secteur' => ['label' => 'Secteur', 'sql' => 'clients.secteur'],
                    'ville' => ['label' => 'Ville', 'sql' => 'clients.ville'], 'statut' => ['label' => 'Statut CRM', 'sql' => 'clients.statut_crm']],
                'mesures' => ['nombre' => ['label' => 'Nombre', 'sql' => 'COUNT(*)'], 'ca' => ['label' => 'CA annuel', 'sql' => 'SUM(clients.ca_annuel)']],
            ],
            'tickets' => [
                'label' => 'Tickets support', 'table' => 'tickets', 'module' => 'support_it', 'date' => 'tickets.created_at',
                'dimensions' => ['filiale' => $filiale, 'categorie' => ['label' => 'Catégorie', 'sql' => 'tickets.categorie'],
                    'priorite' => ['label' => 'Priorité', 'sql' => 'tickets.priorite'], 'statut' => ['label' => 'Statut', 'sql' => 'tickets.statut'], 'mois' => $mois('tickets.created_at')],
                'mesures' => ['nombre' => ['label' => 'Nombre', 'sql' => 'COUNT(*)'],
                    'delai' => ['label' => 'Délai moyen de résolution (h)', 'sql' => 'ROUND(AVG(TIMESTAMPDIFF(MINUTE, tickets.created_at, tickets.resolu_at)) / 60, 1)']],
            ],
            'appels' => [
                'label' => 'Appels & visio', 'table' => 'appels', 'module' => 'communication', 'date' => 'appels.debut',
                'dimensions' => ['canal' => ['label' => 'Canal', 'sql' => 'appels.canal'], 'direction' => ['label' => 'Direction', 'sql' => 'appels.direction'],
                    'statut' => ['label' => 'Statut', 'sql' => 'appels.statut'], 'jour' => ['label' => 'Jour', 'sql' => 'DATE(appels.debut)']],
                'mesures' => ['nombre' => ['label' => 'Nombre', 'sql' => 'COUNT(*)'], 'duree' => ['label' => 'Durée totale (min)', 'sql' => 'ROUND(SUM(appels.duree_secondes) / 60)']],
            ],
        ];
    }

    public function overview(Request $request): JsonResponse
    {
        $annee = (int) $request->query('annee', now()->year);
        $caParMois = Facture::whereYear('date', $annee)->whereNotIn('statut', ['brouillon', 'annulee'])
            ->selectRaw("DATE_FORMAT(date, '%Y-%m') as mois, SUM(montant_ttc) as ca, SUM(montant_ttc - solde_restant) as encaisse")
            ->groupBy('mois')->orderBy('mois')->get();
        $depParMois = Transaction::whereYear('date', $annee)
            ->selectRaw("DATE_FORMAT(date, '%Y-%m') as mois, SUM(debit) as depenses, SUM(credit) as recettes")
            ->groupBy('mois')->orderBy('mois')->get();

        $factTot = Facture::whereNotIn('statut', ['brouillon', 'annulee']);
        $totalFacture = (float) (clone $factTot)->sum('montant_ttc');
        $opps = Opportunite::query();
        $gagnees = (clone $opps)->where('etape', 'gagne')->count();
        $closes = (clone $opps)->whereIn('etape', ['gagne', 'perdu'])->count();

        return response()->json([
            'kpis' => [
                'ca_total' => $totalFacture,
                'taux_recouvrement' => $totalFacture > 0 ? round(($totalFacture - (float) (clone $factTot)->sum('solde_restant')) / $totalFacture * 100, 1) : null,
                'pipeline_pondere' => (float) Opportunite::whereNotIn('etape', ['gagne', 'perdu'])->sum(DB::raw('valeur * probabilite / 100')),
                'taux_conversion' => $closes ? round($gagnees / $closes * 100, 1) : null,
                'effectif' => Employe::count(),
                'masse_salariale' => (float) Employe::sum('salaire'),
                'taux_absenteisme' => $this->absenteisme(),
                'clients' => Client::where('type', 'client')->count(),
                'prospects' => Client::where('type', 'prospect')->count(),
                'contrats_actifs' => Contrat::where('statut', 'actif')->count(),
                'valeur_contrats' => (float) Contrat::where('statut', 'actif')->sum('montant'),
                'tickets_ouverts' => Ticket::whereNotIn('statut', ['resolu', 'ferme'])->count(),
                'appels_30j' => Appel::where('debut', '>=', now()->subDays(30))->count(),
            ],
            'ca_par_mois' => Num::rows($caParMois),
            'depenses_par_mois' => Num::rows($depParMois),
            'ca_par_filiale' => Num::rows(Facture::join('filiales', 'filiales.id', '=', 'factures.filiale_id')->whereNotIn('factures.statut', ['brouillon', 'annulee'])
                ->selectRaw('filiales.nom as filiale, filiales.couleur, SUM(factures.montant_ttc) as ca')->groupBy('filiales.nom', 'filiales.couleur')->orderByDesc('ca')->get()),
            'pipeline_par_etape' => Num::rows(Opportunite::selectRaw('etape, COUNT(*) as nombre, SUM(valeur) as valeur')->groupBy('etape')->get()),
            'effectif_par_departement' => Num::rows(Employe::selectRaw('departement, COUNT(*) as nombre')->groupBy('departement')->orderByDesc('nombre')->get()),
            'top_clients' => Num::rows(Facture::join('clients', 'clients.id', '=', 'factures.client_id')->whereNotIn('factures.statut', ['brouillon', 'annulee'])
                ->selectRaw('clients.nom, SUM(factures.montant_ttc) as ca, COUNT(*) as factures')->groupBy('clients.nom')->orderByDesc('ca')->limit(10)->get()),
        ]);
    }

    public function catalog(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json(['data' => collect($this->datasets())
            ->filter(fn ($d) => $user->canAccess($d['module']))
            ->map(fn ($d, $k) => [
                'cle' => $k, 'label' => $d['label'],
                'dimensions' => collect($d['dimensions'])->map(fn ($x, $kk) => ['cle' => $kk, 'label' => $x['label']])->values(),
                'mesures' => collect($d['mesures'])->map(fn ($x, $kk) => ['cle' => $kk, 'label' => $x['label']])->values(),
            ])->values()]);
    }

    public function explore(Request $request): JsonResponse
    {
        $all = $this->datasets();
        $data = $request->validate([
            'dataset' => 'required|in:'.implode(',', array_keys($all)),
            'dimension' => 'required|string',
            'mesures' => 'required|array|min:1|max:4',
            'mesures.*' => 'string',
            'du' => 'nullable|date',
            'au' => 'nullable|date',
            'limite' => 'nullable|integer|min:1|max:500',
        ]);

        $ds = $all[$data['dataset']];
        abort_unless($request->user()->canAccess($ds['module']), 403);
        $dim = $ds['dimensions'][$data['dimension']] ?? abort(422, 'Dimension inconnue.');

        $q = DB::table($ds['table']);
        $joins = collect([$dim['join'] ?? null])->filter();
        foreach ($joins as $j) {
            $q->leftJoin($j, "{$j}.id", '=', "{$ds['table']}.".rtrim(match ($j) { 'filiales' => 'filiale', 'clients' => 'client' }, 's').'_id');
        }

        $selects = ["{$dim['sql']} as dimension"];
        foreach ($data['mesures'] as $m) {
            $mes = $ds['mesures'][$m] ?? abort(422, "Mesure inconnue : {$m}");
            $selects[] = "{$mes['sql']} as `{$m}`";
        }

        if (! empty($data['du'])) {
            $q->where($ds['date'], '>=', $data['du']);
        }
        if (! empty($data['au'])) {
            $q->where($ds['date'], '<=', $data['au'].' 23:59:59');
        }

        $rows = $q->selectRaw(implode(', ', $selects))
            ->groupByRaw($dim['sql'])
            ->orderByRaw(str_contains($data['dimension'], 'mois') || $data['dimension'] === 'jour' ? 'dimension' : "`{$data['mesures'][0]}` desc")
            ->limit($data['limite'] ?? 100)->get()
            ->map(function ($r) use ($data) {
                $out = ['dimension' => $r->dimension ?? 'Non renseigné'];
                foreach ($data['mesures'] as $m) {
                    $out[$m] = $r->{$m} === null ? null : (float) $r->{$m};
                }

                return $out;
            });

        return response()->json(['data' => $rows]);
    }

    private function absenteisme(): ?float
    {
        $debut = now()->subDays(30)->toDateString();
        $jours = Conge::where('statut', 'approuve')->whereIn('type', ['Maladie', 'Sans solde'])->where('date_debut', '>=', $debut)->sum('jours');
        $effectif = Employe::count();

        return $effectif ? round($jours / ($effectif * 22) * 100, 2) : null;
    }
}
