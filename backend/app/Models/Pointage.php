<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pointage extends ErpModel
{
    public static string $module = 'rh';

    protected $appends = ['employe_nom', 'filiale'];

    protected $hidden = ['employe'];

    protected function casts(): array
    {
        return ['heures_travaillees' => 'float', 'heures_sup' => 'float'];
    }

    public static function eagerRelations(): array
    {
        return ['employe.filiale'];
    }

    protected static function booted(): void
    {
        // Calcul automatique des heures à partir de l'entrée / sortie (journée de 8h).
        static::saving(function (Pointage $p) {
            if ($p->entree && $p->sortie) {
                [$h1, $m1] = array_map('intval', explode(':', $p->entree));
                [$h2, $m2] = array_map('intval', explode(':', $p->sortie));
                $heures = max(0, (($h2 * 60 + $m2) - ($h1 * 60 + $m1)) / 60);
                $p->heures_travaillees = round($heures, 2);
                $p->heures_sup = round(max(0, $heures - 8), 2);
                if ($p->statut === 'en_cours') {
                    $p->statut = 'valide';
                }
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

    public function getFilialeAttribute(): ?string
    {
        return $this->employe?->filiale?->nom;
    }
}
