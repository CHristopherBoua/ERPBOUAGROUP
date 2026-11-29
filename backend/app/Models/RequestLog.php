<?php

namespace App\Models;

use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;

class RequestLog extends Model
{
    use MassPrunable;

    public const UPDATED_AT = null;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['created_at' => 'datetime:Y-m-d\TH:i:s'];
    }

    /** Conservation du trafic : 30 jours. */
    public function prunable()
    {
        return static::where('created_at', '<', now()->subDays(30));
    }
}
