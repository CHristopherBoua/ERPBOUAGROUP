<?php

namespace App\Models;

class Candidat extends ErpModel
{
    public static string $module = 'rh';

    protected function casts(): array
    {
        return ['note' => 'integer'];
    }

    public function poste(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Poste::class);
    }
}
