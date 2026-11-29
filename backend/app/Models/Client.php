<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;

/** Contact de l'annuaire : client, prospect, partenaire ou fournisseur. */
class Client extends ErpModel
{
    public static string $module = 'commercial';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    public static array $listCounts = ['opportunites as nb_opportunites'];

    protected function casts(): array
    {
        return ['ca_annuel' => 'float', 'tags' => 'array', 'accepte_mailing' => 'boolean'];
    }

    protected static function booted(): void
    {
        static::creating(fn (Client $c) => $c->date_creation ??= now()->toDateString());
    }

    public function opportunites(): HasMany
    {
        return $this->hasMany(Opportunite::class);
    }

    public function factures(): HasMany
    {
        return $this->hasMany(Facture::class);
    }

    public function appels(): HasMany
    {
        return $this->hasMany(Appel::class);
    }

    public function contrats(): HasMany
    {
        return $this->hasMany(Contrat::class);
    }
}
