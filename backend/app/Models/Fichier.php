<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Fichier extends ErpModel
{
    use SoftDeletes;

    public static string $module = 'stockage';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected $hidden = ['chemin', 'disk', 'uploader'];

    protected $appends = ['proprietaire'];

    protected function casts(): array
    {
        return [
            'tags' => 'array',
            'partage' => 'boolean',
            'created_at' => 'datetime:Y-m-d\TH:i:s',
            'deleted_at' => 'datetime:Y-m-d\TH:i:s',
        ];
    }

    public static function eagerRelations(): array
    {
        return ['filiale', 'uploader'];
    }

    public function dossier(): BelongsTo
    {
        return $this->belongsTo(Dossier::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function getProprietaireAttribute(): ?string
    {
        return $this->uploader?->name;
    }
}
