<?php

namespace App\Models;

class NoteFrais extends ErpModel
{
    protected $table = 'notes_frais';

    public static string $module = 'finance';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['montant' => 'float', 'justificatif' => 'boolean'];
    }
}
