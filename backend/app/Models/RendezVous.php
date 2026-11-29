<?php

namespace App\Models;

class RendezVous extends ErpModel
{
    protected $table = 'rendez_vous';

    public static string $module = 'secretariat';

    protected static array $nameRefs = ['client' => [Client::class, 'nom']];

    protected function casts(): array
    {
        return ['debut' => 'datetime:Y-m-d\TH:i:s', 'fin' => 'datetime:Y-m-d\TH:i:s', 'participants' => 'array'];
    }
}
