<?php

namespace App\Models;

class Evaluation extends ErpModel
{
    public static string $module = 'rh';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected function casts(): array
    {
        return ['note_globale' => 'float', 'note_objectifs' => 'float', 'note_competences' => 'float', 'note_comportement' => 'float', 'promotion' => 'boolean'];
    }
}
