<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Contrat extends ErpModel
{
    public static string $module = 'juridique';

    protected static array $nameRefs = [
        'filiale' => [Filiale::class, 'nom'],
        'client' => [Client::class, 'nom'],
    ];

    protected $appends = ['jours_restants'];

    protected function casts(): array
    {
        return [
            'montant' => 'float',
            'renouvellement_auto' => 'boolean',
            'clauses' => 'array',
            'historique' => 'array',
        ];
    }

    protected static function booted(): void
    {
        // Historique du workflow : chaque changement de statut est horodaté.
        static::saving(function (Contrat $c) {
            if ($c->isDirty('statut')) {
                $h = $c->historique ?? [];
                $h[] = [
                    'statut' => $c->statut,
                    'date' => now()->toIso8601String(),
                    'par' => auth()->user()?->name,
                ];
                $c->historique = $h;
            }
        });
    }

    public function fichier(): BelongsTo
    {
        return $this->belongsTo(Fichier::class);
    }

    public function getJoursRestantsAttribute(): ?int
    {
        return $this->date_fin ? (int) now()->startOfDay()->diffInDays($this->date_fin, false) : null;
    }
}
