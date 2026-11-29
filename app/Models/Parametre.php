<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Parametre extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['valeur' => 'array'];
    }

    public static function get(string $cle, mixed $defaut = null): mixed
    {
        return static::where('cle', $cle)->value('valeur') ?? $defaut;
    }
}
