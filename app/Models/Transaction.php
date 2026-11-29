<?php

namespace App\Models;

class Transaction extends ErpModel
{
    public static string $module = 'finance';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['debit' => 'float', 'credit' => 'float'];
    }
}
