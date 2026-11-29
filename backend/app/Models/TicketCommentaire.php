<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TicketCommentaire extends ErpModel
{
    public static string $module = 'support_it';

    protected $appends = ['auteur'];

    protected $hidden = ['user'];

    protected function casts(): array
    {
        return ['interne' => 'boolean', 'created_at' => 'datetime:Y-m-d\TH:i:s'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getAuteurAttribute(): ?string
    {
        return $this->user?->name;
    }
}
