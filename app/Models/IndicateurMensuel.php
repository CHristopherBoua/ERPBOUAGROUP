<?php

namespace App\Models;

class IndicateurMensuel extends ErpModel
{
    protected $table = 'indicateurs_mensuels';

    public static string $module = 'finance';

    protected function casts(): array
    {
        return ['ca' => 'float', 'depenses' => 'float', 'objectif' => 'float', 'taux_moyen' => 'float'];
    }
}
