<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Vérifie que l'utilisateur a accès au module et, pour un sous-utilisateur
 * en lecture seule, bloque toute écriture.
 */
class EnsureModuleAccess
{
    /** L'accès est accordé si l'utilisateur possède au moins un des modules listés. */
    public function handle(Request $request, Closure $next, string ...$modules): Response
    {
        $user = $request->user();

        if (! $user || ! collect($modules)->contains(fn ($m) => $user->canAccess($m))) {
            abort(403, 'Accès refusé au module « '.$modules[0].' ».');
        }

        if ($user->lecture_seule && ! $request->isMethodSafe()) {
            abort(403, 'Compte en lecture seule.');
        }

        return $next($request);
    }
}
