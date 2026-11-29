<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;

class NoeudReseau extends ErpModel
{
    protected $table = 'noeuds_reseau';

    public static string $module = 'support_it';

    protected static array $nameRefs = ['filiale' => [Filiale::class, 'nom']];

    protected $hidden = ['agent_token'];

    protected function casts(): array
    {
        return [
            'surveille' => 'boolean',
            'cpu' => 'float',
            'ram' => 'float',
            'disque' => 'float',
            'derniere_verification' => 'datetime:Y-m-d\TH:i:s',
        ];
    }

    public function metriques(): HasMany
    {
        return $this->hasMany(MetriqueReseau::class);
    }

    /**
     * Teste la joignabilité TCP (port déclaré, sinon 443 puis 80) et
     * enregistre le résultat. Renvoie le statut obtenu.
     */
    public function verifier(): string
    {
        $ports = $this->port ? [$this->port] : [443, 80];
        $latence = null;

        foreach ($ports as $port) {
            $t = microtime(true);
            $sock = @fsockopen($this->ip, $port, $errno, $errstr, 3);
            if ($sock) {
                fclose($sock);
                $latence = (int) round((microtime(true) - $t) * 1000);
                break;
            }
        }

        $statut = $latence === null ? 'hors_ligne' : ($latence > 300 ? 'degrade' : 'en_ligne');

        $this->forceFill([
            'statut' => $statut,
            'latence_ms' => $latence,
            'derniere_verification' => now(),
        ])->saveQuietly();

        $this->metriques()->create([
            'statut' => $statut,
            'latence_ms' => $latence,
            'cpu' => $this->cpu,
            'ram' => $this->ram,
            'disque' => $this->disque,
        ]);

        return $statut;
    }
}
