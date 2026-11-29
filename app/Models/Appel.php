<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Appel extends ErpModel
{
    public static string $module = 'communication';

    protected static array $nameRefs = ['client' => [Client::class, 'nom']];

    protected $appends = ['agent'];

    protected $hidden = ['user'];

    protected function casts(): array
    {
        return [
            'debut' => 'datetime:Y-m-d\TH:i:s',
            'rappel_le' => 'datetime:Y-m-d\TH:i:s',
            'participants' => 'array',
        ];
    }

    public static function eagerRelations(): array
    {
        return ['client', 'user'];
    }

    protected static function booted(): void
    {
        static::creating(function (Appel $a) {
            $a->user_id ??= auth()->id();
            // Salle de visioconférence générée automatiquement (Jitsi Meet, sans compte).
            if ($a->canal === 'visio' && ! $a->lien_visio) {
                $a->lien_visio = 'https://meet.jit.si/BOUA-'.strtoupper(bin2hex(random_bytes(6)));
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getAgentAttribute(): ?string
    {
        return $this->user?->name;
    }
}
