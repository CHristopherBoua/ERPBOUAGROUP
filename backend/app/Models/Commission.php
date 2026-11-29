<?php

namespace App\Models;

class Commission extends ErpModel
{
    public static string $module = 'commercial';

    protected function casts(): array
    {
        return ['ca_realise' => 'float', 'ca_objectif' => 'float', 'taux' => 'float', 'montant' => 'float'];
    }
}
