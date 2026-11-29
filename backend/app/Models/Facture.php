<?php

namespace App\Models;

class Facture extends ErpModel
{
    public static string $module = 'finance';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom'], 'client' => [Client::class, 'nom']];

    protected function casts(): array
    {
        return ['montant_ht' => 'float', 'tva' => 'float', 'montant_ttc' => 'float', 'solde_restant' => 'float'];
    }
}
