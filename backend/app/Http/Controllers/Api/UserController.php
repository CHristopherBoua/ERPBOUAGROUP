<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/**
 * Comptes utilisateurs (module admin) et sous-utilisateurs délégués (tous).
 */
class UserController extends Controller
{
    // ─── Administration des comptes ──────────────────────────────────

    public function index(Request $request): JsonResponse
    {
        $q = User::with('filiale', 'parent')->withCount('tokens');
        if ($term = $request->query('q')) {
            $q->where(fn ($w) => $w->where('name', 'like', "%{$term}%")->orWhere('email', 'like', "%{$term}%"));
        }
        if ($role = $request->query('role')) {
            $q->where('role', $role);
        }

        return response()->json([
            'data' => $q->orderBy('name')->get(),
            'roles' => collect(config('erp.roles'))->map(fn ($r, $k) => ['value' => $k, 'label' => $r['label'], 'modules' => $r['modules']])->values(),
            'modules' => collect(config('erp.modules'))->map(fn ($l, $k) => ['value' => $k, 'label' => $l])->values(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validateUser($request, null);
        $user = User::create($data);

        return response()->json(['data' => $user->load('filiale')], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $this->guardSuperAdmin($request, $user);
        $user->update($this->validateUser($request, $user));

        return response()->json(['data' => $user->load('filiale')]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        abort_if($user->id === $request->user()->id, 422, 'Vous ne pouvez pas supprimer votre propre compte.');
        $this->guardSuperAdmin($request, $user);
        $user->delete();

        return response()->json(['message' => 'Compte supprimé']);
    }

    public function revokeTokens(Request $request, User $user): JsonResponse
    {
        $this->guardSuperAdmin($request, $user);
        $user->tokens()->delete();

        return response()->json(['message' => 'Sessions révoquées']);
    }

    // ─── Sous-utilisateurs (délégation) ──────────────────────────────

    public function subIndex(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $request->user()->sousUtilisateurs()->withCount('tokens')->orderBy('name')->get(),
            'modules_disponibles' => collect($request->user()->modulesEffectifs())
                ->map(fn ($m) => ['value' => $m, 'label' => config("erp.modules.{$m}")])->values(),
        ]);
    }

    public function subStore(Request $request): JsonResponse
    {
        $parent = $request->user();
        abort_if($parent->parent_id, 403, 'Un sous-utilisateur ne peut pas créer de sous-utilisateur.');

        $data = $this->validateSub($request, null);
        $user = User::create(array_merge($data, [
            'parent_id' => $parent->id,
            'role' => $parent->role,
            'filiale_id' => $parent->filiale_id,
        ]));

        return response()->json(['data' => $user], 201);
    }

    public function subUpdate(Request $request, User $user): JsonResponse
    {
        abort_unless($user->parent_id === $request->user()->id, 404);
        $user->update($this->validateSub($request, $user));
        if ($user->wasChanged(['actif', 'modules', 'lecture_seule']) && ! $user->actif) {
            $user->tokens()->delete();
        }

        return response()->json(['data' => $user]);
    }

    public function subDestroy(Request $request, User $user): JsonResponse
    {
        abort_unless($user->parent_id === $request->user()->id, 404);
        $user->delete();

        return response()->json(['message' => 'Sous-utilisateur supprimé']);
    }

    // ─────────────────────────────────────────────────────────────────

    private function validateUser(Request $request, ?User $user): array
    {
        $sometimes = $user ? 'sometimes|' : '';

        $data = $request->validate([
            'name' => $sometimes.'required|string|max:120',
            'email' => [$user ? 'sometimes' : 'required', 'email', 'max:150', Rule::unique('users')->ignore($user?->id)],
            'password' => [$user ? 'nullable' : 'required', Password::min(10)->mixedCase()->numbers()],
            'role' => [$sometimes ? 'sometimes' : 'required', Rule::in(array_keys(config('erp.roles')))],
            'filiale_id' => 'nullable|exists:filiales,id',
            'modules' => 'nullable|array',
            'modules.*' => Rule::in(array_merge(['*'], array_keys(config('erp.modules')))),
            'lecture_seule' => 'boolean',
            'actif' => 'boolean',
            'expire_le' => 'nullable|date',
            'telephone' => 'nullable|string|max:40',
            'poste' => 'nullable|string|max:120',
        ]);

        if (empty($data['password'])) {
            unset($data['password']);
        }
        // Seul un super administrateur peut attribuer les rôles à accès total.
        if (in_array($data['role'] ?? null, ['super_admin', 'dg'], true) && ! $request->user()->isSuperAdmin()) {
            abort(403, 'Seul un super administrateur peut attribuer ce rôle.');
        }

        return $data;
    }

    private function validateSub(Request $request, ?User $user): array
    {
        $allowed = $request->user()->modulesEffectifs();

        $data = $request->validate([
            'name' => ($user ? 'sometimes|' : '').'required|string|max:120',
            'email' => [$user ? 'sometimes' : 'required', 'email', Rule::unique('users')->ignore($user?->id)],
            'password' => [$user ? 'nullable' : 'required', Password::min(10)->mixedCase()->numbers()],
            'modules' => ($user ? 'sometimes|' : '').'required|array|min:1',
            'modules.*' => Rule::in($allowed),
            'lecture_seule' => 'boolean',
            'actif' => 'boolean',
            'expire_le' => 'nullable|date|after:today',
            'poste' => 'nullable|string|max:120',
        ]);
        if (empty($data['password'])) {
            unset($data['password']);
        }

        return $data;
    }

    private function guardSuperAdmin(Request $request, User $target): void
    {
        if ($target->isSuperAdmin() && ! $request->user()->isSuperAdmin()) {
            abort(403, 'Seul un super administrateur peut modifier ce compte.');
        }
    }
}
