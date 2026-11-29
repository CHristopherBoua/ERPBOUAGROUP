<?php

namespace App\Http\Middleware;

use App\Support\Keys;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Entrée : camelCase -> snake_case. Sortie JSON : snake_case -> camelCase.
 */
class ConvertCase
{
    public function handle(Request $request, Closure $next): Response
    {
        // input() exclut les fichiers envoyés, qui restent accessibles via file().
        $request->replace(Keys::toSnake($request->input()));
        $request->query->replace(Keys::toSnake($request->query->all()));

        $response = $next($request);

        if ($response instanceof JsonResponse) {
            $response->setData(Keys::toCamel($response->getData(true)));
        }

        return $response;
    }
}
