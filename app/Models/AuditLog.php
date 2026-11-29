<?php

namespace App\Models;

use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuditLog extends Model
{
    use MassPrunable;

    public const UPDATED_AT = null;

    protected $guarded = ['id'];

    protected $appends = ['utilisateur'];

    protected $hidden = ['user'];

    protected function casts(): array
    {
        return ['changes' => 'array', 'created_at' => 'datetime:Y-m-d\TH:i:s'];
    }

    /** Conservation : 365 jours. */
    public function prunable()
    {
        return static::where('created_at', '<', now()->subYear());
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getUtilisateurAttribute(): ?string
    {
        return $this->user?->name;
    }
}
