<?php

namespace App\Models;

class Formation extends ErpModel
{
    public static string $module = 'rh';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['cout' => 'float', 'certifiante' => 'boolean'];
    }
}
