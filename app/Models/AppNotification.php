<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppNotification extends Model
{
    protected $table = 'app_notifications';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['lu_at' => 'datetime:Y-m-d\TH:i:s', 'created_at' => 'datetime:Y-m-d\TH:i:s'];
    }
}
