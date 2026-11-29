<?php

namespace App\Models;

class Livraison extends ErpModel
{
    public static string $module = 'commercial';

    protected static array $nameRefs = [
        'filiale' => [Filiale::class, 'nom'],
        'client' => [Client::class, 'nom'],
    ];

    protected function casts(): array
    {
        return ['articles' => 'array'];
    }

    protected static function booted(): void
    {
        static::creating(function (Livraison $l) {
            $l->numero ??= sprintf('LIV-%d-%04d', now()->year, (static::max('id') ?? 0) + 1);
        });
        static::saving(function (Livraison $l) {
            if ($l->isDirty('statut') && $l->statut === 'livree' && ! $l->date_livraison) {
                $l->date_livraison = now()->toDateString();
            }
        });
    }
}
