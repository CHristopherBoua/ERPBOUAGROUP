<?php

namespace Database\Seeders;

use App\Models\Budget;
use App\Models\Bulletin;
use App\Models\Candidat;
use App\Models\Client;
use App\Models\Commission;
use App\Models\Conge;
use App\Models\Devis;
use App\Models\Employe;
use App\Models\Evaluation;
use App\Models\Facture;
use App\Models\Filiale;
use App\Models\Formation;
use App\Models\IndicateurMensuel;
use App\Models\Opportunite;
use App\Models\Pointage;
use App\Models\Poste;
use App\Models\Produit;
use App\Models\Transaction;
use App\Support\Keys;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Importe les données initiales de l'ERP (issues des anciens fichiers mock du
 * frontend, exportées dans data/seed.json). Les dates sont recalées pour que
 * la « journée de référence » des données (17/09/2026) corresponde à aujourd'hui.
 */
class ErpDataSeeder extends Seeder
{
    private const REFERENCE = '2026-09-17';

    private const FILIALES = [
        'BOUA Group' => ['code' => 'BG', 'secteur' => 'Holding', 'couleur' => '#DC5E13', 'directeur' => 'Kouassi ATTA'],
        'Distribution' => ['code' => 'DIST', 'secteur' => 'Distribution & Négoce', 'couleur' => '#D4A017'],
        'Technologies & Digital' => ['code' => 'TECH', 'secteur' => 'Technologies & Digital', 'couleur' => '#1565C0', 'directeur' => 'Jean-Pierre ASSI'],
        'Fintech' => ['code' => 'FT', 'secteur' => 'Services financiers', 'couleur' => '#00897B', 'directeur' => 'Marie KONÉ'],
        'Industrie' => ['code' => 'IND', 'secteur' => 'Industrie & Maintenance', 'couleur' => '#6A1B9A', 'directeur' => 'Mamadou COULIBALY'],
        'Stratégie & Influence' => ['code' => 'STRAT', 'secteur' => 'Conseil & Stratégie', 'couleur' => '#C62828', 'directeur' => 'Isabelle YAO'],
    ];

    private const ALIAS = ['BOUA Group (Siège)' => 'BOUA Group', 'Technologies' => 'Technologies & Digital'];

    private const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

    private const MOIS_COURTS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

    private int $shiftDays;

    private int $shiftMonths;

    private array $filiales = [];

    public function run(): void
    {
        if (Employe::exists()) {
            $this->command?->info('Données ERP déjà présentes — import ignoré.');

            return;
        }

        $ref = Carbon::parse(self::REFERENCE);
        $this->shiftDays = (int) $ref->diffInDays(now()->startOfDay(), false);
        $this->shiftMonths = (now()->year - $ref->year) * 12 + now()->month - $ref->month;

        $json = json_decode(file_get_contents(__DIR__.'/data/seed.json'), true);
        $d = fn (string $k) => array_map(fn ($row) => Keys::toSnake($this->shiftDates($row)), $json[$k] ?? []);

        DB::transaction(function () use ($json, $d) {
            $this->seedFiliales($json['filialesJour'] ?? []);

            // ─── RH ───────────────────────────────────────────────
            foreach ($d('employes') as $e) {
                Employe::create($this->filiale($e) + $this->except($e, ['id', 'manager_id']));
            }
            foreach ($d('employes') as $e) {
                if ($e['manager_id']) {
                    Employe::whereKey($e['id'])->update(['manager_id' => $e['manager_id']]);
                }
            }
            foreach ($d('demandesConge') as $c) {
                Conge::create([
                    'employe_id' => $c['employe_id'], 'type' => $c['type'], 'date_debut' => $c['date_debut'], 'date_fin' => $c['date_fin'],
                    'jours' => $c['jours'], 'statut' => $c['statut'], 'motif' => $c['motif'], 'date_demande' => $c['date_demande'],
                ]);
            }
            foreach ($d('pointages') as $p) {
                // Création brute : on conserve les heures saisies telles quelles.
                Pointage::insert(array_intersect_key($p, array_flip(['employe_id', 'date', 'entree', 'sortie', 'heures_travaillees', 'heures_sup', 'retard', 'mode', 'statut', 'site']))
                    + ['created_at' => now(), 'updated_at' => now()]);
            }
            $postes = [];
            foreach ($d('postes') as $p) {
                $postes[$p['id']] = Poste::create($this->filiale($p) + $this->except($p, ['id', 'nb_candidatures']))->id;
            }
            foreach ($d('candidats') as $c) {
                Candidat::create(['poste_id' => $postes[$c['poste_id']]] + $this->except($c, ['id', 'poste_id']));
            }
            foreach ($d('formations') as $f) {
                Formation::create($this->filiale($f) + $this->except($f, ['id']));
            }
            foreach ($d('evaluations') as $e) {
                Evaluation::create($this->filiale($e) + $this->except($e, ['id']));
            }
            foreach ($d('bulletins') as $b) {
                Bulletin::create($this->filiale($b) + $this->except($b, ['id']));
            }

            // ─── Finance ──────────────────────────────────────────
            foreach ($d('transactions') as $t) {
                Transaction::create($this->filiale($t) + $this->except($t, ['id']));
            }
            foreach ($d('budgets') as $b) {
                Budget::create($this->filiale($b) + $this->except($b, ['id']) + ['exercice' => now()->year]);
            }
            foreach ($json['evolutionMensuelle'] ?? [] as $i => $m) {
                $this->seedIndicateur(Keys::toSnake($m));
            }

            // ─── Commercial ───────────────────────────────────────
            foreach ($d('clients') as $c) {
                Client::create($this->filiale($c) + $this->except($c, ['id', 'nb_opportunites']));
            }
            foreach ($d('opportunites') as $o) {
                Opportunite::create($this->filiale($o) + ['client_id' => $this->client($o['client'], $o)] + $this->except($o, ['id', 'client']));
            }
            foreach ($d('factures') as $f) {
                Facture::create($this->filiale($f) + ['client_id' => $this->client($f['client'], $f)] + $this->except($f, ['id', 'client']));
            }
            foreach ($d('devis') as $dv) {
                Devis::create($this->filiale($dv) + ['client_id' => $this->client($dv['client'], $dv)] + $this->except($dv, ['id', 'client']));
            }
            foreach ($d('produits') as $p) {
                Produit::create($this->filiale($p) + $this->except($p, ['id'])
                    + ['seuil_alerte' => $p['stock'] >= 999 ? 0 : 5]);
            }
            foreach ($d('commissions') as $c) {
                Commission::create(array_diff_key($c, ['id' => true])); // « filiale » est ici un libellé libre
            }
        });

        $this->command?->info('Données ERP importées (dates décalées de '.$this->shiftDays.' jours).');
    }

    private function seedFiliales(array $jour): void
    {
        $objectifs = collect($jour)->mapWithKeys(fn ($f) => [self::ALIAS[$f['nom']] ?? $f['nom'] => $f['caMois']]);

        foreach (self::FILIALES as $nom => $attrs) {
            $this->filiales[$nom] = Filiale::create(['nom' => $nom, 'ville' => 'Abidjan', 'objectif_mensuel' => $objectifs[$nom] ?? 0] + $attrs)->id;
        }
    }

    private function seedIndicateur(array $m): void
    {
        // « Sep 2026 » → période décalée d'autant de mois que les autres données.
        [$court, $annee] = explode(' ', $m['mois']);
        $idx = array_search($court, self::MOIS_COURTS, true);
        $p = Carbon::create((int) $annee, $idx + 1, 1)->addMonths($this->shiftMonths);

        IndicateurMensuel::create([
            'periode' => $p->toDateString(),
            'mois' => self::MOIS_COURTS[$p->month - 1].' '.$p->year,
            'label' => self::MOIS_COURTS[$p->month - 1].' '.substr((string) $p->year, 2),
            'ca' => $m['ca'], 'depenses' => $m['depenses'], 'objectif' => $m['objectif'],
            'atteints' => $m['atteints'], 'partiels' => $m['partiels'], 'non_atteints' => $m['non_atteints'], 'taux_moyen' => $m['taux_moyen'],
        ]);
    }

    private function filiale(array $row): array
    {
        $nom = $row['filiale'] ?? null;
        $nom = self::ALIAS[$nom] ?? $nom;

        return ['filiale_id' => $this->filiales[$nom] ?? null];
    }

    private function client(string $nom, array $row): int
    {
        $match = Client::where('nom', $nom)->orWhere('nom', 'like', $nom.'%')->value('id');

        return $match ?? Client::create(['nom' => $nom, 'type' => 'client', 'statut_crm' => 'actif', 'filiale_id' => $this->filiale($row)['filiale_id']])->id;
    }

    private function except(array $row, array $keys): array
    {
        return array_diff_key($row, array_flip(array_merge($keys, ['filiale'])));
    }

    private function shiftDates(array $row): array
    {
        foreach ($row as $k => $v) {
            if (is_string($v) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) && preg_match('/date|echeance/i', $k)) {
                $row[$k] = Carbon::parse($v)->addDays($this->shiftDays)->toDateString();
            }
        }

        return $row;
    }
}
