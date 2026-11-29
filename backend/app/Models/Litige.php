<?php

namespace App\Models;

class Litige extends ErpModel
{
    public static string $module = 'juridique';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['montant_en_jeu' => 'float'];
    }
}
