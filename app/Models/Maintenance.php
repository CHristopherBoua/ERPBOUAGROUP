<?php

namespace App\Models;

class Maintenance extends ErpModel
{
    public static string $module = 'support_it';

    protected function casts(): array
    {
        return ['cout' => 'float'];
    }

    public function equipement(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Equipement::class);
    }
}
