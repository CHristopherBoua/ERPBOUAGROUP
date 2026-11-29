<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
            'device' => 'nullable|string|max:100',
        ]);

        // 5 tentatives par minute et par couple email/IP.
        $key = 'login:'.strtolower($data['email']).'|'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, 5)) {
            throw ValidationException::withMessages([
                'email' => 'Trop de tentatives. Réessayez dans '.RateLimiter::availableIn($key).' secondes.',
            ]);
        }

        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            RateLimiter::hit($key, 60);
            $this->log($user, 'connexion_echec', "Échec de connexion pour {$data['email']}", $request);
            throw ValidationException::withMessages(['email' => 'Identifiants incorrects.']);
        }

        if (! $user->estActif()) {
            throw ValidationException::withMessages(['email' => 'Ce compte est désactivé ou expiré.']);
        }

        RateLimiter::clear($key);
        $user->forceFill(['last_login_at' => now(), 'last_login_ip' => $request->ip()])->saveQuietly();
        $this->log($user, 'connexion', "Connexion de {$user->name}", $request);

        $token = $user->createToken($data['device'] ?? 'web')->plainTextToken;

        return response()->json(['token' => $token, 'user' => $this->profile($user)]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $this->profile($request->user())]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();
        $this->log($request->user(), 'deconnexion', 'Déconnexion', $request);

        return response()->json(['message' => 'Déconnecté']);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => 'sometimes|string|max:120',
            'telephone' => 'nullable|string|max:40',
            'poste' => 'nullable|string|max:120',
        ]);
        $user->update($data);

        return response()->json(['user' => $this->profile($user)]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => 'required|current_password',
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()],
        ]);
        $user = $request->user();
        $user->update(['password' => $data['password']]);
        // Révoque les autres sessions.
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        return response()->json(['message' => 'Mot de passe modifié']);
    }

    public function sessions(Request $request): JsonResponse
    {
        $current = $request->user()->currentAccessToken()->id;

        return response()->json(['data' => $request->user()->tokens()->latest('last_used_at')->get()
            ->map(fn ($t) => [
                'id' => $t->id,
                'nom' => $t->name,
                'derniere_utilisation' => $t->last_used_at?->toIso8601String(),
                'creee_le' => $t->created_at->toIso8601String(),
                'courante' => $t->id === $current,
            ])]);
    }

    public function revokeSession(Request $request, int $id): JsonResponse
    {
        $request->user()->tokens()->whereKey($id)->delete();

        return response()->json(['message' => 'Session révoquée']);
    }

    public static function profile(User $user): array
    {
        $user->loadMissing('filiale', 'employe');

        return array_merge($user->toArray(), [
            'employe_id' => $user->employe?->id,
            'initiales' => collect(explode(' ', $user->name))->map(fn ($p) => mb_substr($p, 0, 1))->take(2)->implode(''),
        ]);
    }

    private function log(?User $user, string $action, string $description, Request $request): void
    {
        AuditLog::create([
            'user_id' => $user?->id,
            'action' => $action,
            'module' => 'auth',
            'description' => $description,
            'ip' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
        ]);
    }
}
