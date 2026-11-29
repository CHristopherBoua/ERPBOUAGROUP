<?php

namespace App\Models;

class Equipement extends ErpModel
{
    public static string $module = 'support_it';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['valeur' => 'float'];
    }
}
