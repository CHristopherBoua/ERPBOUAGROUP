<?php

namespace App\Models;

class Poste extends ErpModel
{
    public static string $module = 'rh';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return [];
    }

    public static array $listCounts = ['candidats as nb_candidatures'];

    public function candidats(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Candidat::class);
    }
}
