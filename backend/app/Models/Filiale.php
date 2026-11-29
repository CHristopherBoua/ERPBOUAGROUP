<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;

class Filiale extends ErpModel
{
    public static string $module = 'admin';

    public static array $listCounts = ['employes as effectif'];

    protected function casts(): array
    {
        return ['objectif_mensuel' => 'float', 'actif' => 'boolean'];
    }

    public function employes(): HasMany
    {
        return $this->hasMany(Employe::class);
    }
}
