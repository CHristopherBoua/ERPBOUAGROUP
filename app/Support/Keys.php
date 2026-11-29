<?php

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Conversion des clés entre la base (snake_case) et le frontend (camelCase).
 * Le frontend Next.js manipule les mêmes formes que les anciens fichiers mock.
 */
class Keys
{
    /** Exceptions où la conversion automatique ne donne pas la forme attendue. */
    private const SNAKE_TO_CAMEL = [
        'montant_ht' => 'montantHT',
        'montant_ttc' => 'montantTTC',
        'date_demande' => 'dateDemandeY',
    ];

    public static function toCamel(mixed $value): mixed
    {
        if (! is_array($value)) {
            return $value;
        }

        $out = [];
        foreach ($value as $key => $item) {
            if (is_string($key)) {
                $key = self::SNAKE_TO_CAMEL[$key] ?? Str::camel($key);
            }
            $out[$key] = self::toCamel($item);
        }

        return $out;
    }

    public static function toSnake(mixed $value): mixed
    {
        if (! is_array($value)) {
            return $value;
        }

        static $camelToSnake = null;
        $camelToSnake ??= array_flip(self::SNAKE_TO_CAMEL);

        $out = [];
        foreach ($value as $key => $item) {
            if (is_string($key)) {
                $key = $camelToSnake[$key] ?? Str::snake($key);
            }
            $out[$key] = self::toSnake($item);
        }

        return $out;
    }
}
