<?php

namespace App\Models;

class CompteBancaire extends ErpModel
{
    protected $table = 'comptes_bancaires';

    public static string $module = 'finance';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected $appends = ['variation'];

    protected function casts(): array
    {
        return ['solde' => 'float', 'solde_precedent' => 'float', 'actif' => 'boolean'];
    }

    protected static function booted(): void
    {
        // À chaque mise à jour du solde, l'ancien solde devient la référence de variation.
        static::updating(function (CompteBancaire $c) {
            if ($c->isDirty('solde')) {
                $c->solde_precedent = $c->getOriginal('solde');
                $c->date_releve ??= now()->toDateString();
            }
        });
    }

    public function getVariationAttribute(): ?float
    {
        return $this->solde_precedent ? round(($this->solde - $this->solde_precedent) / $this->solde_precedent * 100, 1) : null;
    }
}
