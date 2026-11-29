<?php

namespace App\Models;

class MetriqueReseau extends ErpModel
{
    protected $table = 'metriques_reseau';

    public static string $module = 'support_it';

    protected function casts(): array
    {
        return ['cpu' => 'float', 'ram' => 'float', 'disque' => 'float'];
    }

    public const UPDATED_AT = null;
}
