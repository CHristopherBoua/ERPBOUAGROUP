<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Alerte extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'acquittee_at' => 'datetime:Y-m-d\TH:i:s',
            'resolue_at' => 'datetime:Y-m-d\TH:i:s',
            'derniere_detection' => 'datetime:Y-m-d\TH:i:s',
            'created_at' => 'datetime:Y-m-d\TH:i:s',
        ];
    }
}
