<?php

namespace App\Models;

class Produit extends ErpModel
{
    public static string $module = 'commercial';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['prix_unitaire' => 'float', 'actif' => 'boolean'];
    }
}
