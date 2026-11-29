<?php

namespace App\Http\Middleware;

use App\Models\RequestLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/**
 * Journalise chaque appel API (trafic) pour le tableau de bord de surveillance.
 */
class LogApiRequest
{
    public function handle(Request $request, Closure $next): Response
    {
        $start = microtime(true);
        $response = $next($request);

        // Les sondes de santé et l'ingestion de métriques ne polluent pas le journal.
        if ($request->is('api/monitoring/metrics') || $request->is('up')) {
            return $response;
        }

        try {
            RequestLog::create([
                'user_id' => $request->user()?->id,
                'method' => $request->method(),
                'path' => substr('/'.ltrim($request->path(), '/'), 0, 255),
                'route' => $request->route()?->uri(),
                'status' => $response->getStatusCode(),
                'duration_ms' => (int) round((microtime(true) - $start) * 1000),
                'ip' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 255),
                'bytes' => strlen((string) $response->getContent()),
            ]);
        } catch (Throwable) {
            // Le journal ne doit jamais casser une requête.
        }

        return $response;
    }
}
