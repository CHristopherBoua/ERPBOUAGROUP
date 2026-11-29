<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use App\Models\PushSubscription;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = AppNotification::where('user_id', $request->user()->id);

        return response()->json([
            'data' => (clone $q)->latest()->limit(50)->get(),
            'non_lues' => (clone $q)->whereNull('lu_at')->count(),
            'push' => [
                'active' => Notifier::pushEnabled(),
                'public_key' => config('services.webpush.public_key'),
            ],
        ]);
    }

    public function markRead(Request $request, int $id): JsonResponse
    {
        AppNotification::where('user_id', $request->user()->id)->whereKey($id)->update(['lu_at' => now()]);

        return response()->json(['message' => 'ok']);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        AppNotification::where('user_id', $request->user()->id)->whereNull('lu_at')->update(['lu_at' => now()]);

        return response()->json(['message' => 'ok']);
    }

    public function subscribe(Request $request): JsonResponse
    {
        // Les clés envoyées par PushManager sont imbriquées dans « keys ».
        $data = $request->validate([
            'endpoint' => 'required|url|max:500',
            'keys.p256dh' => 'required|string',
            'keys.auth' => 'required|string',
        ]);

        PushSubscription::updateOrCreate(
            ['endpoint' => $data['endpoint']],
            [
                'user_id' => $request->user()->id,
                'public_key' => $data['keys']['p256dh'],
                'auth_token' => $data['keys']['auth'],
                'user_agent' => substr((string) $request->userAgent(), 0, 255),
            ]
        );

        return response()->json(['message' => 'Abonnement enregistré'], 201);
    }

    public function unsubscribe(Request $request): JsonResponse
    {
        PushSubscription::where('user_id', $request->user()->id)->where('endpoint', $request->input('endpoint'))->delete();

        return response()->json(['message' => 'Désabonné']);
    }

    public function test(Request $request): JsonResponse
    {
        Notifier::send($request->user(), 'Notification de test', 'Les notifications BOUA ERP fonctionnent.', 'succes', '/dashboard');

        return response()->json(['message' => 'Envoyée']);
    }
}
