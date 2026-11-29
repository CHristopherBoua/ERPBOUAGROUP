<?php

namespace App\Models;

class Declaration extends ErpModel
{
    public static string $module = 'rh';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['montant' => 'float'];
    }

    protected static function booted(): void
    {
        static::saving(function (Declaration $d) {
            if ($d->isDirty('statut') && in_array($d->statut, ['soumise', 'validee'], true) && ! $d->date_soumission) {
                $d->date_soumission = now()->toDateString();
            }
        });
    }
}
