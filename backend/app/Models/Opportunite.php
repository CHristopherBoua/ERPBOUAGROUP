<?php

namespace App\Models;

class Opportunite extends ErpModel
{
    public static string $module = 'commercial';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom'], 'client' => [Client::class, 'nom']];

    protected function casts(): array
    {
        return ['valeur' => 'float'];
    }
}
