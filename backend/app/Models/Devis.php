<?php

namespace App\Models;

class Devis extends ErpModel
{
    protected $table = 'devis';

    public static string $module = 'commercial';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom'], 'client' => [Client::class, 'nom']];

    protected function casts(): array
    {
        return ['montant_ht' => 'float', 'tva' => 'float', 'montant_ttc' => 'float', 'lignes' => 'array'];
    }
}
