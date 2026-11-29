<?php

namespace App\Models;

class Courrier extends ErpModel
{
    public static string $module = 'secretariat';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected static function booted(): void
    {
        // Numérotation du registre : CE-2026-0001 (entrant), CS- (sortant), CI- (interne)
        static::creating(function (Courrier $c) {
            if (! $c->reference) {
                $prefix = ['entrant' => 'CE', 'sortant' => 'CS', 'interne' => 'CI'][$c->sens] ?? 'CO';
                $year = now()->year;
                $n = static::where('reference', 'like', "{$prefix}-{$year}-%")->count() + 1;
                $c->reference = sprintf('%s-%d-%04d', $prefix, $year, $n);
            }
        });
    }
}
