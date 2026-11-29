<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Alerte;
use App\Services\AlertScanner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlertController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $modules = $request->user()->modulesEffectifs();
        $q = Alerte::whereIn('module', $modules);

        if ($statut = $request->query('statut')) {
            $q->whereIn('statut', explode(',', $statut));
        } else {
            $q->whereIn('statut', ['ouverte', 'acquittee']);
        }
        if ($niveau = $request->query('niveau')) {
            $q->where('niveau', $niveau);
        }

        $alertes = $q->orderByRaw("FIELD(niveau, 'critique', 'attention', 'info')")->latest('derniere_detection')->limit(300)->get();

        return response()->json([
            'data' => $alertes,
            'stats' => [
                'critique' => Alerte::whereIn('module', $modules)->where('statut', 'ouverte')->where('niveau', 'critique')->count(),
                'attention' => Alerte::whereIn('module', $modules)->where('statut', 'ouverte')->where('niveau', 'attention')->count(),
                'info' => Alerte::whereIn('module', $modules)->where('statut', 'ouverte')->where('niveau', 'info')->count(),
                'acquittees' => Alerte::whereIn('module', $modules)->where('statut', 'acquittee')->count(),
            ],
        ]);
    }

    public function acknowledge(Request $request, Alerte $alerte): JsonResponse
    {
        abort_unless($request->user()->canAccess($alerte->module), 403);
        $alerte->update(['statut' => 'acquittee', 'acquittee_par' => $request->user()->id, 'acquittee_at' => now()]);

        return response()->json(['data' => $alerte]);
    }

    public function scan(AlertScanner $scanner): JsonResponse
    {
        return response()->json(['data' => $scanner->run()]);
    }
}
