<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\MetriqueReseau;
use App\Models\NoeudReseau;
use App\Models\RequestLog;
use App\Models\User;
use App\Support\Num;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Throwable;

/**
 * Tableau de bord d'audit et de surveillance : trafic API, journaux d'audit,
 * état du réseau, santé du système.
 */
class MonitoringController extends Controller
{
    public function traffic(Request $request): JsonResponse
    {
        $heures = min(max((int) $request->query('heures', 24), 1), 720);
        $depuis = now()->subHours($heures);
        $base = RequestLog::where('created_at', '>=', $depuis);

        $format = $heures > 48 ? '%Y-%m-%d' : '%Y-%m-%d %H:00';
        $serie = (clone $base)->selectRaw("DATE_FORMAT(created_at, '{$format}') as periode, COUNT(*) as requetes,
                SUM(status >= 400 AND status < 500) as erreurs_4xx, SUM(status >= 500) as erreurs_5xx,
                ROUND(AVG(duration_ms)) as latence_moy, SUM(bytes) as octets")
            ->groupBy('periode')->orderBy('periode')->get();

        return response()->json([
            'resume' => [
                'requetes' => (clone $base)->count(),
                'utilisateurs' => (clone $base)->distinct('user_id')->count('user_id'),
                'ips' => (clone $base)->distinct('ip')->count('ip'),
                'latence_moy' => (int) round((clone $base)->avg('duration_ms') ?? 0),
                'latence_p95' => $this->percentile((clone $base), 95),
                'erreurs' => (clone $base)->where('status', '>=', 400)->count(),
                'erreurs_5xx' => (clone $base)->where('status', '>=', 500)->count(),
                'volume' => (int) (clone $base)->sum('bytes'),
            ],
            'serie' => Num::rows($serie),
            'top_routes' => Num::rows((clone $base)->selectRaw('method, route, COUNT(*) as n, ROUND(AVG(duration_ms)) as latence')
                ->groupBy('method', 'route')->orderByDesc('n')->limit(10)->get()),
            'lentes' => Num::rows((clone $base)->selectRaw('method, route, ROUND(AVG(duration_ms)) as latence, COUNT(*) as n')
                ->groupBy('method', 'route')->having('n', '>=', 3)->orderByDesc('latence')->limit(5)->get()),
            'codes' => Num::rows((clone $base)->selectRaw('status, COUNT(*) as n')->groupBy('status')->orderBy('status')->get()),
            'top_ips' => Num::rows((clone $base)->selectRaw('ip, COUNT(*) as n, SUM(status IN (401,403,429)) as refus')
                ->groupBy('ip')->orderByDesc('n')->limit(10)->get()),
            'top_utilisateurs' => (clone $base)->whereNotNull('user_id')->selectRaw('user_id, COUNT(*) as n')
                ->groupBy('user_id')->orderByDesc('n')->limit(8)->get()
                ->map(fn ($r) => ['utilisateur' => User::find($r->user_id)?->name, 'n' => $r->n]),
        ]);
    }

    public function logs(Request $request): JsonResponse
    {
        $type = $request->query('type', 'audit');

        if ($type === 'requetes') {
            $q = RequestLog::query()->latest('id');
            if ($s = $request->query('status')) {
                $s === 'erreurs' ? $q->where('status', '>=', 400) : $q->where('status', $s);
            }
            if ($ip = $request->query('ip')) {
                $q->where('ip', $ip);
            }
            if ($t = $request->query('q')) {
                $q->where('path', 'like', "%{$t}%");
            }

            return response()->json(['data' => $q->limit(300)->get()]);
        }

        if ($type === 'systeme') {
            return response()->json(['data' => $this->tailLaravelLog((int) $request->query('lignes', 200))]);
        }

        $q = AuditLog::with('user')->latest('id');
        foreach (['action', 'module'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        if ($t = $request->query('q')) {
            $q->where('description', 'like', "%{$t}%");
        }
        if ($u = $request->query('user_id')) {
            $q->where('user_id', $u);
        }

        return response()->json(['data' => $q->limit(300)->get()]);
    }

    public function health(): JsonResponse
    {
        $checks = [];

        $t = microtime(true);
        try {
            DB::select('select 1');
            $checks['base_de_donnees'] = ['ok' => true, 'detail' => DB::connection()->getDriverName().' · '.round((microtime(true) - $t) * 1000).' ms'];
        } catch (Throwable $e) {
            $checks['base_de_donnees'] = ['ok' => false, 'detail' => $e->getMessage()];
        }

        try {
            Cache::put('health-check', 1, 10);
            $checks['cache'] = ['ok' => Cache::get('health-check') === 1, 'detail' => config('cache.default')];
        } catch (Throwable $e) {
            $checks['cache'] = ['ok' => false, 'detail' => $e->getMessage()];
        }

        try {
            $checks['file_attente'] = ['ok' => true, 'detail' => config('queue.default').' · '.Queue::size().' tâche(s) en attente'];
        } catch (Throwable $e) {
            $checks['file_attente'] = ['ok' => false, 'detail' => $e->getMessage()];
        }
        $echecs = DB::table('failed_jobs')->count();
        $checks['taches_echouees'] = ['ok' => $echecs === 0, 'detail' => "{$echecs} tâche(s) échouée(s)"];

        $taille = 0;
        try {
            $taille = (int) DB::table('information_schema.tables')->where('table_schema', DB::getDatabaseName())
                ->sum(DB::raw('data_length + index_length'));
        } catch (Throwable) {
        }

        return response()->json([
            'checks' => $checks,
            'systeme' => [
                'php' => PHP_VERSION,
                'laravel' => app()->version(),
                'environnement' => app()->environment(),
                'fuseau' => config('app.timezone'),
                'stockage' => config('filesystems.default'),
                'mail' => config('mail.default'),
                'taille_base' => $taille,
                'memoire_php' => memory_get_usage(true),
                'heure_serveur' => now()->toIso8601String(),
            ],
            'tables' => $this->tableSizes(),
        ]);
    }

    public function network(): JsonResponse
    {
        $noeuds = NoeudReseau::with('filiale')->orderBy('nom')->get();
        $historique = MetriqueReseau::where('created_at', '>=', now()->subDay())
            ->selectRaw("noeud_reseau_id, DATE_FORMAT(created_at, '%H:00') as heure, ROUND(AVG(latence_ms)) as latence,
                ROUND(AVG(cpu),1) as cpu, SUM(statut = 'hors_ligne') as pannes")
            ->groupBy('noeud_reseau_id', 'heure')->orderBy('heure')->get()->groupBy('noeud_reseau_id');

        return response()->json([
            'noeuds' => $noeuds,
            'historique' => $historique,
            'resume' => [
                'total' => $noeuds->count(),
                'en_ligne' => $noeuds->where('statut', 'en_ligne')->count(),
                'degrade' => $noeuds->where('statut', 'degrade')->count(),
                'hors_ligne' => $noeuds->where('statut', 'hors_ligne')->count(),
                'disponibilite_24h' => $this->availability(),
            ],
        ]);
    }

    /**
     * Ingestion des métriques poussées par un agent installé sur un serveur / routeur.
     * Authentification par jeton d'agent (en-tête X-Agent-Token), sans compte utilisateur.
     */
    public function ingest(Request $request): JsonResponse
    {
        $token = (string) $request->header('X-Agent-Token');
        abort_if(strlen($token) < 32, 401);
        $noeud = NoeudReseau::where('agent_token', hash('sha256', $token))->first();
        abort_unless($noeud, 401);

        $data = $request->validate([
            'cpu' => 'nullable|numeric|between:0,100',
            'ram' => 'nullable|numeric|between:0,100',
            'disque' => 'nullable|numeric|between:0,100',
            'trafic_entrant' => 'nullable|integer|min:0',
            'trafic_sortant' => 'nullable|integer|min:0',
            'uptime_secondes' => 'nullable|integer|min:0',
            'latence_ms' => 'nullable|integer|min:0',
        ]);

        $noeud->forceFill($data + ['statut' => 'en_ligne', 'derniere_verification' => now()])->saveQuietly();
        $noeud->metriques()->create(array_intersect_key($data, array_flip(['cpu', 'ram', 'disque', 'trafic_entrant', 'trafic_sortant', 'latence_ms'])) + ['statut' => 'en_ligne']);

        return response()->json(['message' => 'ok']);
    }

    // ─────────────────────────────────────────────────────────────────

    private function percentile($query, int $p): int
    {
        $n = (clone $query)->count();
        if ($n === 0) {
            return 0;
        }
        $offset = (int) floor($n * $p / 100) - 1;

        return (int) (clone $query)->orderBy('duration_ms')->skip(max($offset, 0))->value('duration_ms');
    }

    private function availability(): ?float
    {
        $total = MetriqueReseau::where('created_at', '>=', now()->subDay())->count();
        if (! $total) {
            return null;
        }
        $ok = MetriqueReseau::where('created_at', '>=', now()->subDay())->where('statut', '!=', 'hors_ligne')->count();

        return round($ok / $total * 100, 2);
    }

    private function tableSizes(): array
    {
        try {
            return DB::table('information_schema.tables')->where('table_schema', DB::getDatabaseName())
                ->selectRaw('table_name as nom, table_rows as lignes, (data_length + index_length) as taille')
                ->orderByDesc('taille')->limit(15)->get()->all();
        } catch (Throwable) {
            return [];
        }
    }

    private function tailLaravelLog(int $lignes): array
    {
        $file = storage_path('logs/laravel.log');
        if (! is_file($file)) {
            return [];
        }
        $lignes = min(max($lignes, 10), 1000);
        $fh = fopen($file, 'r');
        $size = filesize($file);
        fseek($fh, max(0, $size - 256 * 1024));
        $content = stream_get_contents($fh);
        fclose($fh);

        $entries = preg_split('/(?=^\[\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2})/m', $content, -1, PREG_SPLIT_NO_EMPTY);
        $entries = array_slice($entries, -$lignes);

        return array_reverse(array_map(function ($e) {
            preg_match('/^\[([^\]]+)\]\s+\w+\.(\w+):\s*(.*)/s', $e, $m);

            return [
                'date' => $m[1] ?? null,
                'niveau' => strtolower($m[2] ?? 'info'),
                'message' => mb_substr(trim($m[3] ?? $e), 0, 2000),
            ];
        }, $entries));
    }
}
