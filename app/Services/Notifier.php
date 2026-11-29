<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Models\PushSubscription;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;
use Throwable;

/**
 * Notifications in-app (cloche) + notifications push navigateur (Web Push / VAPID),
 * reçues même quand l'application est fermée.
 */
class Notifier
{
    /**
     * @param  User|iterable<User>|int|array<int>  $users
     */
    public static function send(mixed $users, string $titre, ?string $message = null, string $type = 'info', ?string $lien = null): void
    {
        $users = self::resolveUsers($users);
        if ($users->isEmpty()) {
            return;
        }

        foreach ($users as $user) {
            AppNotification::create([
                'user_id' => $user->id,
                'titre' => $titre,
                'message' => $message,
                'type' => $type,
                'lien' => $lien,
            ]);
        }

        self::push($users->pluck('id')->all(), [
            'title' => $titre,
            'body' => $message,
            'url' => $lien ?? '/dashboard',
            'type' => $type,
        ]);
    }

    /** Utilisateurs actifs ayant accès à un module (ex. "rh" pour les validations de congés). */
    public static function toModule(string $module, string $titre, ?string $message = null, string $type = 'info', ?string $lien = null): void
    {
        $users = User::query()->where('actif', true)->whereNull('parent_id')->get()
            ->filter(fn (User $u) => $u->canAccess($module));

        self::send($users, $titre, $message, $type, $lien);
    }

    public static function pushEnabled(): bool
    {
        return (bool) (config('services.webpush.public_key') && config('services.webpush.private_key'));
    }

    private static function push(array $userIds, array $payload): void
    {
        if (! self::pushEnabled()) {
            return;
        }

        $subs = PushSubscription::whereIn('user_id', $userIds)->get();
        if ($subs->isEmpty()) {
            return;
        }

        try {
            $webPush = new WebPush(['VAPID' => [
                'subject' => config('services.webpush.subject'),
                'publicKey' => config('services.webpush.public_key'),
                'privateKey' => config('services.webpush.private_key'),
            ]]);

            foreach ($subs as $sub) {
                $webPush->queueNotification(Subscription::create([
                    'endpoint' => $sub->endpoint,
                    'publicKey' => $sub->public_key,
                    'authToken' => $sub->auth_token,
                ]), json_encode($payload));
            }

            foreach ($webPush->flush() as $report) {
                // Abonnement expiré (navigateur désinstallé, permission retirée) : on le supprime.
                if ($report->isSubscriptionExpired()) {
                    PushSubscription::where('endpoint', $report->getEndpoint())->delete();
                }
            }
        } catch (Throwable $e) {
            Log::warning('Web push échoué : '.$e->getMessage());
        }
    }

    private static function resolveUsers(mixed $users): Collection
    {
        if ($users instanceof User) {
            return collect([$users]);
        }
        if (is_int($users)) {
            return User::whereKey($users)->get();
        }
        $items = collect($users)->filter();
        if ($items->every(fn ($u) => is_int($u))) {
            return User::whereIn('id', $items->all())->get();
        }

        return $items->values();
    }
}
