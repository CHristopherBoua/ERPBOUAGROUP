<?php

namespace App\Models\Concerns;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Throwable;

trait Auditable
{
    /** Champs jamais recopiés dans le journal. */
    protected static array $auditHidden = ['password', 'remember_token', 'agent_token', 'contenu'];

    public static function bootAuditable(): void
    {
        static::created(fn (Model $m) => static::writeAudit($m, 'creation', $m->getAttributes()));
        static::updated(fn (Model $m) => static::writeAudit($m, 'modification', [
            'avant' => array_intersect_key($m->getOriginal(), $m->getChanges()),
            'apres' => $m->getChanges(),
        ]));
        static::deleted(fn (Model $m) => static::writeAudit($m, 'suppression', $m->getOriginal()));
    }

    protected static function writeAudit(Model $model, string $action, array $changes): void
    {
        if (app()->runningInConsole() && ! app()->runningUnitTests()) {
            return; // pas d'audit pendant les seeders / commandes
        }

        $strip = function (array $a) use (&$strip) {
            foreach ($a as $k => $v) {
                if (in_array($k, static::$auditHidden, true)) {
                    $a[$k] = '***';
                } elseif (is_array($v)) {
                    $a[$k] = $strip($v);
                }
            }

            return $a;
        };

        try {
            $request = request();
            AuditLog::create([
                'user_id' => $request?->user()?->id,
                'action' => $action,
                'module' => property_exists($model, 'module') ? $model::$module : null,
                'auditable_type' => class_basename($model),
                'auditable_id' => $model->getKey(),
                'description' => ucfirst($action).' '.class_basename($model).' #'.$model->getKey(),
                'changes' => $strip($changes),
                'ip' => $request?->ip(),
                'user_agent' => substr((string) $request?->userAgent(), 0, 255),
            ]);
        } catch (Throwable) {
            // l'audit ne doit pas bloquer l'opération métier
        }
    }
}
