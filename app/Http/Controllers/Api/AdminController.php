<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Parametre;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;

/** Paramètres de la plateforme et synthèse « Sécurité & accès ». */
class AdminController extends Controller
{
    /** Valeurs par défaut, complétées par ce qui est enregistré en base. */
    private const DEFAUTS = [
        'general' => [
            'nom_entreprise' => 'BOUA Group', 'devise' => 'XOF', 'langue' => 'fr', 'fuseau_horaire' => 'Africa/Abidjan',
            'exercice_fiscal' => 'janvier', 'format_date' => 'DD/MM/YYYY',
        ],
        'notifications' => [
            'budget' => true, 'candidatures' => true, 'devis' => true, 'rapport_hebdo' => false, 'declarations' => true, 'connexions_suspectes' => true,
        ],
        'securite' => [
            'duree_session_minutes' => 10080, 'mot_de_passe_longueur' => 10, 'tentatives_connexion' => 5,
        ],
    ];

    public function parametres(): JsonResponse
    {
        $stockes = Parametre::pluck('valeur', 'cle')->all();
        $out = [];
        foreach (self::DEFAUTS as $cle => $defaut) {
            $out[$cle] = array_merge($defaut, (array) ($stockes[$cle] ?? []));
        }

        return response()->json(['data' => $out]);
    }

    public function enregistrerParametres(Request $request): JsonResponse
    {
        $data = $request->validate([
            'general' => 'sometimes|array',
            'general.nom_entreprise' => 'sometimes|string|max:120',
            'general.devise' => 'sometimes|string|max:8',
            'general.langue' => 'sometimes|in:fr,en',
            'general.fuseau_horaire' => 'sometimes|timezone',
            'general.exercice_fiscal' => 'sometimes|string|max:20',
            'general.format_date' => 'sometimes|string|max:20',
            'notifications' => 'sometimes|array',
            'notifications.*' => 'boolean',
            'securite' => 'sometimes|array',
            'securite.duree_session_minutes' => 'sometimes|integer|min:15|max:525600',
            'securite.mot_de_passe_longueur' => 'sometimes|integer|min:8|max:64',
            'securite.tentatives_connexion' => 'sometimes|integer|min:3|max:20',
        ]);

        foreach ($data as $cle => $valeur) {
            $valeur = array_intersect_key($valeur, self::DEFAUTS[$cle]);
            Parametre::updateOrCreate(['cle' => $cle], ['valeur' => array_merge((array) Parametre::get($cle, []), $valeur), 'modifie_par' => $request->user()->id]);
        }

        AuditLog::create([
            'user_id' => $request->user()->id, 'action' => 'modification', 'module' => 'admin',
            'description' => 'Paramètres modifiés : '.implode(', ', array_keys($data)), 'changes' => $data, 'ip' => $request->ip(),
        ]);

        return $this->parametres();
    }

    public function securite(): JsonResponse
    {
        $users = User::all();
        $roles = collect(config('erp.roles'))->map(fn ($r, $k) => [
            'cle' => $k,
            'label' => $r['label'],
            'modules' => in_array('*', $r['modules'], true)
                ? ['Tous les modules']
                : collect($r['modules'])->map(fn ($m) => config("erp.modules.{$m}", $m))->values(),
            'nb_utilisateurs' => $users->where('role', $k)->whereNull('parent_id')->count(),
        ])->values();

        $depuis = now()->subDay();

        return response()->json([
            'roles' => $roles,
            'stats' => [
                'comptes' => $users->whereNull('parent_id')->count(),
                'sous_utilisateurs' => $users->whereNotNull('parent_id')->count(),
                'comptes_inactifs' => $users->where('actif', false)->count(),
                'sessions_actives' => PersonalAccessToken::where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
                    ->where('last_used_at', '>=', now()->subDay())->count(),
                'connexions_24h' => AuditLog::where('action', 'connexion')->where('created_at', '>=', $depuis)->count(),
                'echecs_24h' => AuditLog::where('action', 'connexion_echec')->where('created_at', '>=', $depuis)->count(),
            ],
            'connexions' => AuditLog::with('user')->whereIn('action', ['connexion', 'connexion_echec', 'deconnexion'])
                ->latest('id')->limit(25)->get(),
        ]);
    }
}
