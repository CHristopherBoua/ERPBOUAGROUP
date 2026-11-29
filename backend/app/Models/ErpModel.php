<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Modèle de base de l'ERP.
 *
 * - `$nameRefs` déclare les relations exposées au frontend par leur nom
 *   (ex. "filiale" => "Fintech") au lieu d'un objet, comme dans les anciens mocks.
 *   À l'écriture, le nom est résolu vers la clé étrangère correspondante.
 * - Toute création / modification / suppression est tracée dans audit_logs.
 */
abstract class ErpModel extends Model
{
    use Auditable;

    protected $guarded = ['id', 'created_at', 'updated_at'];

    /** @var array<string, array{0: class-string<Model>, 1: string}> relation => [modèle, colonne nom] */
    protected static array $nameRefs = [];

    /** Relations à compter lors des listes (withCount). */
    public static array $listCounts = [];

    /** Module de rattachement pour le journal d'audit. */
    public static string $module = '';

    public static function nameRefs(): array
    {
        return static::$nameRefs;
    }

    /** Relations à charger systématiquement pour la sérialisation. */
    public static function eagerRelations(): array
    {
        return array_keys(static::$nameRefs);
    }

    /**
     * Convertit {"filiale": "Fintech"} en {"filiale_id": 3}. Un nom inconnu
     * produit un id null que la validation `exists` refusera si le champ est requis.
     */
    public static function resolveNameRefs(array $data): array
    {
        foreach (static::$nameRefs as $relation => [$model, $column]) {
            if (array_key_exists($relation, $data) && ! array_key_exists("{$relation}_id", $data)) {
                $name = $data[$relation];
                $data["{$relation}_id"] = ($name === null || $name === '')
                    ? null
                    : ($model::where($column, $name)->value('id') ?? 0);
            }
            unset($data[$relation]);
        }

        return $data;
    }

    public function toArray(): array
    {
        $array = parent::toArray();

        foreach (static::$nameRefs as $relation => [, $column]) {
            if ($this->relationLoaded($relation)) {
                $array[$relation] = $this->getRelation($relation)?->{$column};
            }
        }

        return $array;
    }

    public function filiale(): BelongsTo
    {
        return $this->belongsTo(Filiale::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }
}
