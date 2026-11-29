<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;

class CampagneMailing extends ErpModel
{
    protected $table = 'campagnes_mailing';

    public static string $module = 'secretariat';

    protected function casts(): array
    {
        return [
            'segment' => 'array',
            'programmee_le' => 'datetime:Y-m-d\TH:i:s',
            'envoyee_le' => 'datetime:Y-m-d\TH:i:s',
        ];
    }

    protected static function booted(): void
    {
        static::creating(fn (CampagneMailing $c) => $c->created_by ??= auth()->id());
    }

    /** Contacts ciblés par le segment (type, secteur, ville, filiale_id, tags). */
    public function destinataires(): Builder
    {
        $s = $this->segment ?? [];
        $q = Client::query()->where('accepte_mailing', true)->whereNotNull('email')->where('email', '!=', '');

        foreach (['type', 'secteur', 'ville', 'filiale_id', 'statut_crm'] as $field) {
            if (! empty($s[$field])) {
                $q->whereIn($field, (array) $s[$field]);
            }
        }
        if (! empty($s['tags'])) {
            $q->where(function ($w) use ($s) {
                foreach ((array) $s['tags'] as $tag) {
                    $w->orWhereJsonContains('tags', $tag);
                }
            });
        }

        return $q;
    }
}
