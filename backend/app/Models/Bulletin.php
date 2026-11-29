<?php

namespace App\Models;

class Bulletin extends ErpModel
{
    public static string $module = 'rh';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['salaire_brut' => 'float', 'cotisations' => 'float', 'salaire_net' => 'float'];
    }
}
