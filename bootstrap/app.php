<?php

use App\Http\Middleware\ConvertCase;
use App\Http\Middleware\EnsureActiveUser;
use App\Http\Middleware\EnsureModuleAccess;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\LogApiRequest;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Laravel Cloud place l'application derrière un proxy : on fait confiance aux en-têtes X-Forwarded-*.
        $middleware->trustProxies(at: '*');

        $middleware->api(prepend: [LogApiRequest::class, ConvertCase::class]);
        $middleware->web(append: [HandleInertiaRequests::class, SecurityHeaders::class]);

        $middleware->alias([
            'module' => EnsureModuleAccess::class,
            'active' => EnsureActiveUser::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
