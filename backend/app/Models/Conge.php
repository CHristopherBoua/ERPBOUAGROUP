<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Conge extends ErpModel
{
    public static string $module = 'rh';

    protected $appends = ['employe_nom', 'employe_poste', 'filiale', 'manager_id'];

    protected $hidden = ['employe'];

    protected function casts(): array
    {
        return ['jours' => 'float'];
    }

    public static function eagerRelations(): array
    {
        return ['employe.filiale'];
    }

    protected static function booted(): void
    {
        static::saving(function (Conge $c) {
            $c->date_demande ??= now()->toDateString();
            if (! $c->jours && $c->date_debut && $c->date_fin) {
                $c->jours = \Carbon\Carbon::parse($c->date_debut)->diffInWeekdays(\Carbon\Carbon::parse($c->date_fin)) + 1;
            }
        });
    }

    public function employe(): BelongsTo
    {
        return $this->belongsTo(Employe::class);
    }

    public function getEmployeNomAttribute(): ?string
    {
        return $this->employe?->nom_complet;
    }

    public function getEmployePosteAttribute(): ?string
    {
        return $this->employe?->poste;
    }

    public function getFilialeAttribute(): ?string
    {
        return $this->employe?->filiale?->nom;
    }

    public function getManagerIdAttribute(): ?int
    {
        return $this->employe?->manager_id;
    }
}
