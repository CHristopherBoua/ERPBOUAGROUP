<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Alerte;
use App\Models\Budget;
use App\Models\Client;
use App\Models\Commission;
use App\Models\Conge;
use App\Models\Devis;
use App\Models\Employe;
use App\Models\Facture;
use App\Models\Filiale;
use App\Models\IndicateurMensuel;
use App\Models\Opportunite;
use App\Models\Pointage;
use App\Models\Produit;
use App\Models\Ticket;
use App\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Données agrégées du tableau de bord + jeu complet chargé par le frontend
 * au démarrage pour alimenter les écrans existants.
 */
class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $today = now()->toDateString();
        $debutMois = now()->startOfMonth()->toDateString();

        $filiales = Filiale::where('actif', true)->orderBy('id')->get()->map(function (Filiale $f) use ($today, $debutMois) {
            return [
                'id' => $f->id,
                'nom' => $f->nom,
                'color' => $f->couleur,
                // Encaissements du jour (crédits sur journaux Banque / Caisse / Ventes)
                'entrees' => (float) Transaction::where('filiale_id', $f->id)->where('date', $today)->sum('credit'),
                'ca_mois' => (float) Facture::where('filiale_id', $f->id)->where('date', '>=', $debutMois)
                    ->whereNotIn('statut', ['brouillon', 'annulee'])->sum('montant_ttc'),
                'depenses_mois' => (float) Transaction::where('filiale_id', $f->id)->where('date', '>=', $debutMois)->sum('debit'),
                'visiteurs' => Pointage::where('date', $today)->whereHas('employe', fn ($q) => $q->where('filiale_id', $f->id))
                    ->whereNotNull('entree')->count(),
                'clients' => Client::where('filiale_id', $f->id)->where('type', 'client')->count(),
            ];
        });

        return response()->json([
            'evolution_mensuelle' => IndicateurMensuel::orderBy('periode')->get(),
            'filiales_jour' => $filiales,
            'kpis' => [
                'employes' => Employe::count(),
                'employes_actifs' => Employe::where('statut', 'actif')->count(),
                'conges_en_attente' => Conge::where('statut', 'en_attente')->count(),
                'factures_impayees' => (float) Facture::whereIn('statut', ['envoyee', 'partiellement_payee', 'en_retard'])->sum('solde_restant'),
                'pipeline' => (float) Opportunite::whereNotIn('etape', ['gagne', 'perdu'])->sum('valeur'),
                'tickets_ouverts' => Ticket::whereNotIn('statut', ['resolu', 'ferme'])->count(),
                'alertes_critiques' => Alerte::where('statut', 'ouverte')->where('niveau', 'critique')->count(),
                'stock_bas' => Produit::whereColumn('stock', '<=', 'seuil_alerte')->where('actif', true)->count(),
            ],
        ]);
    }

    /**
     * Jeu de données consolidé chargé au démarrage du frontend. Chaque bloc
     * n'est inclus que si l'utilisateur a accès au module correspondant.
     */
    public function bootstrap(Request $request): JsonResponse
    {
        $u = $request->user();
        $out = [];
        $can = fn (string $m) => $u->canAccess($m);

        $out['filiales'] = Filiale::withCount('employes as effectif')->orderBy('id')->get();

        if ($can('rh')) {
            $out['employes'] = Employe::with('filiale')->orderBy('id')->get();
            $out['demandes_conge'] = Conge::with('employe.filiale')->orderByDesc('date_demande')->get();
            $out['pointages'] = Pointage::with('employe.filiale')->orderByDesc('date')->limit(500)->get();
            $out['postes'] = \App\Models\Poste::with('filiale')->withCount('candidats as nb_candidatures')->get();
            $out['candidats'] = \App\Models\Candidat::all();
            $out['formations'] = \App\Models\Formation::with('filiale')->get();
            $out['evaluations'] = \App\Models\Evaluation::with('filiale')->get();
            $out['bulletins'] = \App\Models\Bulletin::with('filiale')->get();
        }
        if ($can('finance') || $can('dashboard')) {
            $out['factures'] = Facture::with('filiale', 'client')->orderByDesc('date')->get();
            $out['transactions'] = Transaction::with('filiale')->orderByDesc('date')->limit(1000)->get();
            $out['budgets'] = Budget::with('filiale')->get();
        }
        if ($can('commercial') || $can('dashboard') || $can('secretariat')) {
            $out['clients'] = Client::with('filiale')->withCount('opportunites as nb_opportunites')->orderBy('nom')->get();
        }
        if ($can('commercial')) {
            $out['opportunites'] = Opportunite::with('filiale', 'client')->get();
            $out['devis'] = Devis::with('filiale', 'client')->orderByDesc('date')->get();
            $out['produits'] = Produit::with('filiale')->get();
            $out['commissions'] = Commission::orderByDesc('id')->get();
        }
        if ($can('dashboard')) {
            $dash = $this->index()->getData(true);
            $out['evolution_mensuelle'] = $dash['evolution_mensuelle'];
            $out['filiales_jour'] = $dash['filiales_jour'];
            $out['kpis'] = $dash['kpis'];
        }

        return response()->json($out);
    }
}
