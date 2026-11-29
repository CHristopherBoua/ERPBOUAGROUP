<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Un compte désactivé ou expiré perd immédiatement l'accès, même avec un jeton valide. */
class EnsureActiveUser
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && ! $user->estActif()) {
            $user->currentAccessToken()?->delete();
            abort(401, 'Compte désactivé ou expiré.');
        }

        return $next($request);
    }
}
