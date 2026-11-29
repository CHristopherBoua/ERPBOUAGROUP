<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\CompteBancaire;
use App\Models\Declaration;
use App\Models\Facture;
use App\Models\Filiale;
use App\Models\Livraison;
use App\Models\NoteFrais;
use App\Models\Paiement;
use App\Support\Keys;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Notes de frais, reçus de paiement, déclarations sociales, livraisons et comptes
 * bancaires, repris des anciens écrans (data/extra.json). Même recalage de dates
 * que ErpDataSeeder : le 17/09/2026 des données correspond à aujourd'hui.
 */
class ErpOperationsSeeder extends Seeder
{
    private const REFERENCE = '2026-09-17';

    private const ALIAS = [
        'Technologies & Transformation Digitale' => 'Technologies & Digital',
        "Distribution d'équipements industriels" => 'Distribution',
        'Technologies' => 'Technologies & Digital',
    ];

    private int $shift;

    private array $filiales;

    public function run(): void
    {
        if (NoteFrais::exists() || Paiement::exists()) {
            $this->command?->info('Opérations déjà importées — ignoré.');

            return;
        }

        $this->shift = (int) Carbon::parse(self::REFERENCE)->diffInDays(now()->startOfDay(), false);
        $this->filiales = Filiale::pluck('id', 'nom')->all();
        $json = json_decode(file_get_contents(__DIR__.'/data/extra.json'), true);
        $rows = fn (string $k) => array_map(fn ($r) => Keys::toSnake($this->shiftDates($r)), $json[$k] ?? []);

        DB::transaction(function () use ($rows) {
            foreach ($rows('notesFrais') as $n) {
                NoteFrais::create([
                    'beneficiaire' => trim(($n['employe']['prenom'] ?? '').' '.($n['employe']['nom'] ?? '')),
                    'poste' => $n['employe']['poste'] ?? null,
                    'date' => $n['date'], 'categorie' => $n['categorie'], 'description' => $n['description'], 'montant' => $n['montant'],
                    'justificatif' => (bool) $n['justificatif'], 'statut' => $n['statut'], 'filiale_id' => $this->filiale($n['filiale'] ?? null),
                ]);
            }

            // Reçus importés « en l'état » : leur effet sur les factures est déjà reflété dans les soldes.
            Paiement::withoutEvents(function () use ($rows) {
                foreach ($rows('recus') as $r) {
                    Paiement::create([
                        'numero' => $r['numero'], 'date_emission' => $r['date_emission'], 'date_reglement' => $r['date_reglement'] ?? null,
                        'client_id' => $this->client($r['client'], $r['filiale'] ?? null),
                        'facture_id' => Facture::where('numero', $r['ref_facture'])->value('id'), 'ref_facture' => $r['ref_facture'],
                        'montant_ht' => $r['montant_ht'], 'tva' => $r['tva'], 'montant_ttc' => $r['montant_ttc'],
                        'mode_reglement' => $r['mode_reglement'], 'reference' => $r['reference'], 'statut' => $r['statut'],
                        'filiale_id' => $this->filiale($r['filiale'] ?? null), 'emetteur' => $r['emetteur'] ?? null,
                    ]);
                }
            });

            foreach ($rows('declarations') as $d) {
                Declaration::create([
                    'type' => $d['type'], 'libelle' => $d['libelle'], 'periode' => $d['periode'], 'echeance' => $d['echeance'],
                    'montant' => $d['montant'], 'statut' => $d['statut'], 'reference' => $d['reference'] ?? null,
                    'filiale_id' => $this->filiale($d['filiale'] ?? null),
                ]);
            }

            foreach ($rows('livraisons') as $l) {
                Livraison::create([
                    'numero' => $l['numero'], 'client_id' => $this->client($l['client'], $l['filiale'] ?? null), 'ref_commande' => $l['ref_commande'] ?? null,
                    'date_commande' => $l['date_commande'] ?? null, 'date_prevue' => $l['date_prevue'], 'date_livraison' => $l['date_livraison'] ?? null,
                    'articles' => $l['articles'] ?? [], 'destination' => $l['destination'] ?? null, 'transporteur' => $l['transporteur'] ?? null,
                    'statut' => $l['statut'], 'filiale_id' => $this->filiale($l['filiale'] ?? null),
                ]);
            }

            foreach ($rows('banques') as $b) {
                $variation = (float) ($b['variation'] ?? 0);
                CompteBancaire::create([
                    'nom' => $b['nom'], 'banque' => trim(explode('—', $b['nom'])[0]), 'numero' => $b['numero'], 'devise' => $b['devise'] ?? 'FCFA',
                    'solde' => $b['solde'], 'solde_precedent' => round($b['solde'] / (1 + $variation / 100), 2), 'date_releve' => now()->toDateString(),
                ]);
            }
        });

        $this->command?->info('Opérations importées : notes de frais, reçus, déclarations, livraisons, comptes bancaires.');
    }

    private function filiale(?string $nom): ?int
    {
        $nom = self::ALIAS[$nom] ?? $nom;

        return $this->filiales[$nom] ?? null;
    }

    private function client(string $nom, ?string $filiale): int
    {
        return Client::where('nom', $nom)->value('id')
            ?? Client::create(['nom' => $nom, 'type' => 'client', 'statut_crm' => 'actif', 'filiale_id' => $this->filiale($filiale)])->id;
    }

    private function shiftDates(array $row): array
    {
        foreach ($row as $k => $v) {
            if (is_string($v) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) && preg_match('/date|echeance/i', $k)) {
                $row[$k] = Carbon::parse($v)->addDays($this->shift)->toDateString();
            }
        }

        return $row;
    }
}
