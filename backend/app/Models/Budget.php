<?php

namespace App\Models;

class Budget extends ErpModel
{
    public static string $module = 'finance';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['budget_initial' => 'float', 'budget_revise' => 'float', 'engage' => 'float', 'realise' => 'float'];
    }
}
