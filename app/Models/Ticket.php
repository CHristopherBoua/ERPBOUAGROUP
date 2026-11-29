<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ticket extends ErpModel
{
    public static string $module = 'support_it';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    /** Délai de résolution cible (heures) par priorité. */
    public const SLA_HEURES = ['critique' => 4, 'haute' => 8, 'normale' => 24, 'basse' => 72];

    protected $appends = ['demandeur', 'assigne', 'sla_depasse'];

    protected $hidden = ['demandeurUser', 'assigneUser'];

    protected function casts(): array
    {
        return [
            'echeance_sla' => 'datetime:Y-m-d\TH:i:s',
            'pris_en_charge_at' => 'datetime:Y-m-d\TH:i:s',
            'resolu_at' => 'datetime:Y-m-d\TH:i:s',
            'created_at' => 'datetime:Y-m-d\TH:i:s',
        ];
    }

    public static function eagerRelations(): array
    {
        return ['filiale', 'demandeurUser', 'assigneUser'];
    }

    protected static function booted(): void
    {
        static::creating(function (Ticket $t) {
            $t->demandeur_id ??= auth()->id();
            $t->priorite ??= 'normale';
            $t->reference ??= sprintf('TK-%s-%05d', now()->format('ym'), (static::max('id') ?? 0) + 1);
            $t->echeance_sla ??= now()->addHours(self::SLA_HEURES[$t->priorite] ?? 24);
        });

        static::saving(function (Ticket $t) {
            if ($t->isDirty('statut')) {
                if ($t->statut === 'en_cours' && ! $t->pris_en_charge_at) {
                    $t->pris_en_charge_at = now();
                }
                if (in_array($t->statut, ['resolu', 'ferme'], true) && ! $t->resolu_at) {
                    $t->resolu_at = now();
                }
            }
        });
    }

    public function demandeurUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'demandeur_id');
    }

    public function assigneUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigne_id');
    }

    public function equipement(): BelongsTo
    {
        return $this->belongsTo(Equipement::class);
    }

    public function commentaires(): HasMany
    {
        return $this->hasMany(TicketCommentaire::class)->latest();
    }

    public function getDemandeurAttribute(): ?string
    {
        return $this->demandeurUser?->name;
    }

    public function getAssigneAttribute(): ?string
    {
        return $this->assigneUser?->name;
    }

    public function getSlaDepasseAttribute(): bool
    {
        if (! $this->echeance_sla) {
            return false;
        }
        $fin = $this->resolu_at ?? now();

        return $fin->greaterThan($this->echeance_sla);
    }
}
