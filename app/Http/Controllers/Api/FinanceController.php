<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompteBancaire;
use App\Models\Declaration;
use App\Models\Facture;
use App\Models\IndicateurMensuel;
use App\Models\NoteFrais;
use App\Models\Produit;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

/**
 * États financiers calculés à partir des écritures (table transactions) :
 * grand livre, compte de résultat, bilan simplifié et tableau de trésorerie.
 * Les comptes suivent la numérotation du plan comptable (classe = 1er chiffre).
 */
class FinanceController extends Controller
{
    private const LIBELLES = [
        '101' => 'Capital social', '106' => 'Réserves', '120' => 'Résultat de l\'exercice', '161' => 'Emprunts',
        '211' => 'Terrains', '213' => 'Constructions', '218' => 'Matériel & mobilier', '241' => 'Matériel industriel',
        '311' => 'Marchandises', '321' => 'Matières premières',
        '401' => 'Fournisseurs', '411' => 'Clients', '421' => 'Personnel — rémunérations dues', '431' => 'Sécurité sociale (CNPS)',
        '441' => 'État — impôts', '445' => 'État — TVA', '447' => 'État — impôts retenus', '471' => 'Comptes d\'attente / notes de frais',
        '512' => 'Banques', '521' => 'Banques', '531' => 'Caisse', '571' => 'Caisse', '585' => 'Virements internes',
        '601' => 'Achats de marchandises', '602' => 'Achats de matières', '604' => 'Achats de prestations', '605' => 'Eau, électricité',
        '606' => 'Achats non stockés (fournitures)', '611' => 'Sous-traitance', '613' => 'Locations', '615' => 'Entretien & réparations',
        '616' => 'Assurances', '618' => 'Documentation, séminaires', '622' => 'Commissions & honoraires', '623' => 'Publicité',
        '624' => 'Transports', '625' => 'Déplacements & missions', '626' => 'Télécoms & abonnements', '627' => 'Frais bancaires',
        '631' => 'Formation & impôts sur salaires', '635' => 'Impôts et taxes', '641' => 'Salaires', '645' => 'Charges sociales',
        '661' => 'Charges financières', '681' => 'Dotations aux amortissements',
        '701' => 'Ventes de produits', '704' => 'Prestations de services', '706' => 'Prestations de services', '707' => 'Ventes de marchandises',
        '708' => 'Produits annexes', '758' => 'Produits divers', '761' => 'Produits financiers',
    ];

    private const CLASSES = [
        '1' => 'Capitaux', '2' => 'Immobilisations', '3' => 'Stocks', '4' => 'Tiers', '5' => 'Trésorerie', '6' => 'Charges', '7' => 'Produits',
    ];

    private function libelle(?string $compte): string
    {
        $c = (string) $compte;

        return self::LIBELLES[substr($c, 0, 3)] ?? (self::CLASSES[substr($c, 0, 1)] ?? 'Compte divers');
    }

    private function ecritures(int $exercice): Collection
    {
        return Transaction::with('filiale')->whereYear('date', $exercice)->where('statut', '!=', 'annule')
            ->orderBy('date')->orderBy('id')->get();
    }

    public function grandLivre(Request $request): JsonResponse
    {
        $exercice = (int) $request->query('exercice', now()->year);
        $ecritures = $this->ecritures($exercice);

        $comptes = $ecritures->groupBy(fn ($t) => (string) $t->compte)->map(function ($lignes, $compte) {
            $solde = 0;

            return [
                'numero' => (string) $compte ?: '—',
                'libelle' => $this->libelle($compte),
                'classe' => substr($compte, 0, 1),
                'total_debit' => (float) $lignes->sum('debit'),
                'total_credit' => (float) $lignes->sum('credit'),
                'solde' => (float) ($lignes->sum('debit') - $lignes->sum('credit')),
                'ecritures' => $lignes->map(function ($t) use (&$solde) {
                    $solde += $t->debit - $t->credit;

                    return [
                        'id' => $t->id, 'date' => $t->date, 'reference' => $t->reference, 'libelle' => $t->libelle, 'tiers' => $t->tiers,
                        'journal' => $t->journal, 'debit' => $t->debit, 'credit' => $t->credit, 'solde' => round($solde, 2),
                        'filiale' => $t->filiale?->nom, 'statut' => $t->statut,
                    ];
                })->values(),
            ];
        })->sortKeys()->values();

        return response()->json([
            'exercice' => $exercice,
            'comptes' => $comptes,
            'totaux' => ['debit' => (float) $ecritures->sum('debit'), 'credit' => (float) $ecritures->sum('credit')],
            'exercices' => $this->exercices(),
        ]);
    }

    public function resultat(Request $request): JsonResponse
    {
        $exercice = (int) $request->query('exercice', now()->year);
        $ecritures = $this->ecritures($exercice);

        $par = fn (string $classe, bool $produit) => $ecritures->filter(fn ($t) => str_starts_with((string) $t->compte, $classe))
            ->groupBy(fn ($t) => substr((string) $t->compte, 0, 3))
            ->map(fn ($l, $c) => [
                'compte' => (string) $c,
                'libelle' => $this->libelle($c),
                'montant' => (float) ($produit ? $l->sum('credit') - $l->sum('debit') : $l->sum('debit') - $l->sum('credit')),
            ])->sortKeys()->values();

        $produits = $par('7', true);
        $charges = $par('6', false);
        $totalProduits = (float) $produits->sum('montant');
        $totalCharges = (float) $charges->sum('montant');

        $mensuel = collect(range(1, 12))->map(function ($m) use ($ecritures, $exercice) {
            $mois = $ecritures->filter(fn ($t) => Carbon::parse($t->date)->month === $m);
            $p = $mois->filter(fn ($t) => str_starts_with((string) $t->compte, '7'))->sum(fn ($t) => $t->credit - $t->debit);
            $c = $mois->filter(fn ($t) => str_starts_with((string) $t->compte, '6'))->sum(fn ($t) => $t->debit - $t->credit);

            return ['mois' => Carbon::create($exercice, $m, 1)->locale('fr')->translatedFormat('M'), 'produits' => (float) $p, 'charges' => (float) $c, 'resultat' => (float) ($p - $c)];
        });

        return response()->json([
            'exercice' => $exercice,
            'produits' => $produits,
            'charges' => $charges,
            'total_produits' => $totalProduits,
            'total_charges' => $totalCharges,
            'resultat' => $totalProduits - $totalCharges,
            'mensuel' => $mensuel,
            // Indicateurs de pilotage saisis (CA / dépenses consolidés) pour comparaison.
            'indicateurs' => IndicateurMensuel::whereYear('periode', $exercice)->orderBy('periode')->get(['label', 'ca', 'depenses']),
            'exercices' => $this->exercices(),
        ]);
    }

    public function bilan(Request $request): JsonResponse
    {
        $exercice = (int) $request->query('exercice', now()->year);
        $jusqua = Carbon::create($exercice, 12, 31)->toDateString();
        $ecr = Transaction::where('date', '<=', $jusqua)->where('statut', '!=', 'annule')->get();
        $net = fn (string $prefixe) => (float) $ecr->filter(fn ($t) => str_starts_with((string) $t->compte, $prefixe))->sum(fn ($t) => $t->debit - $t->credit);

        $resultat = -$net('7') - $net('6');
        $stocksProduits = (float) Produit::where('stock', '<', 999)->get()->sum(fn ($p) => $p->stock * $p->prix_unitaire);
        $creancesClients = (float) Facture::whereNotIn('statut', ['brouillon', 'annulee'])->where('date', '<=', $jusqua)->sum('solde_restant');
        $tresorerie = (float) CompteBancaire::where('actif', true)->sum('solde');

        $actif = [
            ['code' => 'A1', 'libelle' => 'Immobilisations', 'montant' => max(0, $net('2'))],
            ['code' => 'A2', 'libelle' => 'Stocks (catalogue valorisé)', 'montant' => max(0, $net('3')) + $stocksProduits],
            ['code' => 'A3', 'libelle' => 'Créances clients (factures non soldées)', 'montant' => $creancesClients],
            ['code' => 'A4', 'libelle' => 'Autres créances (comptes de tiers débiteurs)', 'montant' => max(0, $net('42') + $net('43') + $net('44') + $net('47'))],
            ['code' => 'A5', 'libelle' => 'Trésorerie (comptes bancaires)', 'montant' => $tresorerie],
        ];
        $passif = [
            ['code' => 'P1', 'libelle' => 'Capitaux propres', 'montant' => max(0, -$net('1'))],
            ['code' => 'P2', 'libelle' => 'Résultat de l\'exercice', 'montant' => $resultat],
            ['code' => 'P3', 'libelle' => 'Dettes fournisseurs', 'montant' => max(0, -$net('40'))],
            ['code' => 'P4', 'libelle' => 'Dettes fiscales et sociales', 'montant' => max(0, -($net('42') + $net('43') + $net('44')))
                + (float) Declaration::whereIn('statut', ['a_soumettre', 'en_retard'])->sum('montant')],
            ['code' => 'P5', 'libelle' => 'Notes de frais à rembourser', 'montant' => (float) NoteFrais::where('statut', 'approuve')->sum('montant')],
        ];
        $totalActif = array_sum(array_column($actif, 'montant'));
        $totalPassif = array_sum(array_column($passif, 'montant'));

        return response()->json([
            'exercice' => $exercice,
            'actif' => $actif,
            'passif' => $passif,
            'total_actif' => $totalActif,
            'total_passif' => $totalPassif,
            // Sans écritures d'ouverture (capital, report à nouveau), l'écart reflète les soldes non saisis.
            'ecart' => $totalActif - $totalPassif,
            'exercices' => $this->exercices(),
        ]);
    }

    public function tresorerie(): JsonResponse
    {
        $debut = now()->startOfMonth()->subMonths(5);
        $flux = Transaction::whereIn('journal', ['Banque', 'Caisse'])->where('statut', '!=', 'annule')->where('date', '>=', $debut)->get();

        $mensuel = collect(range(0, 5))->map(function ($i) use ($flux, $debut) {
            $m = $debut->copy()->addMonths($i);
            $l = $flux->filter(fn ($t) => Carbon::parse($t->date)->isSameMonth($m));
            $e = (float) $l->sum('credit');
            $s = (float) $l->sum('debit');

            return ['mois' => ucfirst($m->locale('fr')->translatedFormat('M')), 'entrees' => $e, 'sorties' => $s, 'solde' => $e - $s];
        });

        // Prévisions sur 6 semaines : encaissements attendus (factures) et décaissements (déclarations, frais).
        $previsions = collect(range(0, 5))->map(function ($i) {
            $d = now()->startOfWeek()->addWeeks($i);
            $f = $d->copy()->endOfWeek();
            $factures = Facture::whereIn('statut', ['envoyee', 'partiellement_payee', 'en_retard'])->where('solde_restant', '>', 0);
            $confirme = (float) (clone $factures)->whereBetween('echeance', [$d->toDateString(), $f->toDateString()])->sum('solde_restant');
            // Les créances déjà échues sont reportées en « à risque » sur la semaine en cours.
            $risque = $i === 0 ? (float) (clone $factures)->where('echeance', '<', $d->toDateString())->sum('solde_restant') : 0.0;
            $sorties = (float) Declaration::whereIn('statut', ['a_soumettre', 'en_retard'])->whereBetween('echeance', [$d->toDateString(), $f->toDateString()])->sum('montant')
                + ($i === 0 ? (float) NoteFrais::where('statut', 'approuve')->sum('montant') : 0.0);

            return ['semaine' => 'S'.$d->isoWeek().' — '.$d->format('d/m'), 'prevu' => $confirme + $risque, 'confirme' => $confirme, 'risque' => $risque, 'sorties' => $sorties];
        });

        return response()->json([
            'banques' => CompteBancaire::with('filiale')->where('actif', true)->orderByDesc('solde')->get(),
            'mensuel' => $mensuel,
            'previsions' => $previsions,
        ]);
    }

    private function exercices(): array
    {
        $annees = Transaction::selectRaw('DISTINCT YEAR(date) as a')->orderByDesc('a')->pluck('a')->map(fn ($a) => (int) $a)->all();

        return $annees ?: [now()->year];
    }
}
