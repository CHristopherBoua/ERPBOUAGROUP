<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Dossier extends ErpModel
{
    public static string $module = 'stockage';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    public static array $listCounts = ['fichiers as nb_fichiers', 'enfants as nb_dossiers'];

    protected function casts(): array
    {
        return ['partage' => 'boolean'];
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Dossier::class, 'parent_id');
    }

    public function enfants(): HasMany
    {
        return $this->hasMany(Dossier::class, 'parent_id');
    }

    public function fichiers(): HasMany
    {
        return $this->hasMany(Fichier::class);
    }

    /** Fil d'Ariane du dossier racine jusqu'à celui-ci. */
    public function chemin(): array
    {
        $parts = [];
        $d = $this;
        while ($d) {
            array_unshift($parts, ['id' => $d->id, 'nom' => $d->nom]);
            $d = $d->parent;
        }

        return $parts;
    }
}
