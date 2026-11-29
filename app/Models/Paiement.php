<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Reçu de paiement. Un reçu validé et rattaché à une facture diminue son solde
 * restant (et met à jour son statut) ; une annulation le rétablit.
 */
class Paiement extends ErpModel
{
    public static string $module = 'finance';

    protected static array $nameRefs = [
        'filiale' => [Filiale::class, 'nom'],
        'client' => [Client::class, 'nom'],
    ];

    protected function casts(): array
    {
        return ['montant_ht' => 'float', 'tva' => 'float', 'montant_ttc' => 'float'];
    }

    protected static function booted(): void
    {
        static::creating(function (Paiement $p) {
            $p->numero ??= sprintf('REC-%d-%04d', now()->year, (static::max('id') ?? 0) + 1);
            $p->date_emission ??= now()->toDateString();
            if ($p->facture_id && $f = Facture::find($p->facture_id)) {
                $p->client_id ??= $f->client_id;
                $p->filiale_id ??= $f->filiale_id;
                $p->ref_facture ??= $f->numero;
            }
            if (! $p->montant_ht && $p->montant_ttc) {
                $p->montant_ht = round($p->montant_ttc - ($p->tva ?? 0), 2);
            }
        });

        static::created(fn (Paiement $p) => $p->statut === 'valide' && $p->imputer(1));

        static::updated(function (Paiement $p) {
            if (! $p->wasChanged('statut')) {
                return;
            }
            if ($p->getOriginal('statut') === 'valide') {
                $p->imputer(-1);
            }
            if ($p->statut === 'valide') {
                $p->imputer(1);
            }
        });

        static::deleted(fn (Paiement $p) => $p->statut === 'valide' && $p->imputer(-1));
    }

    public function facture(): BelongsTo
    {
        return $this->belongsTo(Facture::class);
    }

    /** Applique (+1) ou retire (-1) le montant du reçu sur la facture liée. */
    public function imputer(int $sens): void
    {
        $f = $this->facture_id ? Facture::find($this->facture_id) : null;
        if (! $f) {
            return;
        }
        $solde = max(0, min($f->montant_ttc, $f->solde_restant - $sens * $this->montant_ttc));
        $statut = match (true) {
            $solde <= 0 => 'payee',
            $solde < $f->montant_ttc => 'partiellement_payee',
            // Plus aucun règlement : la facture redevient « envoyée », ou « en retard » si elle est échue.
            in_array($f->statut, ['payee', 'partiellement_payee'], true) => $f->echeance && now()->startOfDay()->gt($f->echeance) ? 'en_retard' : 'envoyee',
            default => $f->statut,
        };
        $f->update(['solde_restant' => $solde, 'statut' => $statut]);
    }
}
