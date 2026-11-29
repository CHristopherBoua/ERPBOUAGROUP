<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ErpModel;
use App\Support\Exporter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * CRUD générique piloté par config/erp.php (clé « resources »).
 *
 * GET    /api/{res}?q=&{filtre}=&sort=-date&per_page=100&page=1
 * GET    /api/{res}/export?format=csv|xlsx
 * POST   /api/{res}
 * GET    /api/{res}/{id}
 * PUT    /api/{res}/{id}
 * DELETE /api/{res}/{id}
 */
class CrudController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $def = $this->definition($request);
        $perPage = min(max((int) $request->query('per_page', 500), 1), 1000);

        $page = $this->query($request, $def)->paginate($perPage);

        return response()->json([
            'data' => $page->items(),
            'meta' => [
                'total' => $page->total(),
                'page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'last_page' => $page->lastPage(),
            ],
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $def = $this->definition($request);
        $rows = $this->query($request, $def)->limit(20000)->get()->map->toArray()->all();

        return Exporter::download(
            $rows,
            $request->route('resource').'-'.now()->format('Ymd-His'),
            $request->query('format', 'csv')
        );
    }

    public function show(Request $request): JsonResponse
    {
        $def = $this->definition($request);

        return response()->json(['data' => $this->find($request, $def)]);
    }

    public function store(Request $request): JsonResponse
    {
        $def = $this->definition($request);
        /** @var class-string<ErpModel> $model */
        $model = $def['model'];

        $data = $this->validated($request, $def, creating: true);
        $record = $model::create($data);

        return response()->json(['data' => $this->reload($record, $def)], 201);
    }

    public function update(Request $request): JsonResponse
    {
        $def = $this->definition($request);
        $record = $this->find($request, $def);

        $record->update($this->validated($request, $def, creating: false));

        return response()->json(['data' => $this->reload($record, $def)]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $def = $this->definition($request);
        $this->find($request, $def)->delete();

        return response()->json(['message' => 'Supprimé']);
    }

    // ─────────────────────────────────────────────────────────────────

    private function definition(Request $request): array
    {
        $def = config('erp.resources.'.$request->route('resource'));
        abort_unless($def, 404);

        return $def;
    }

    private function query(Request $request, array $def): Builder
    {
        /** @var class-string<ErpModel> $model */
        $model = $def['model'];
        $q = $model::query()->with($model::eagerRelations());

        if ($model::$listCounts) {
            $q->withCount($model::$listCounts);
        }

        // Recherche plein texte simple sur les colonnes déclarées.
        if ($term = trim((string) $request->query('q'))) {
            $q->where(function (Builder $w) use ($def, $term) {
                foreach ($def['search'] ?? [] as $col) {
                    $w->orWhere($col, 'like', "%{$term}%");
                }
            });
        }

        // Filtres exacts (valeurs multiples séparées par des virgules). Le nom de
        // filiale / client est accepté et converti en identifiant.
        $filters = $model::resolveNameRefs(Arr::only($request->query(), array_merge(
            $def['filters'] ?? [],
            array_keys($model::nameRefs())
        )));
        foreach ($filters as $col => $value) {
            if (! in_array($col, $def['filters'] ?? [], true) || $value === null || $value === '') {
                continue;
            }
            $values = is_array($value) ? $value : explode(',', (string) $value);
            $q->whereIn($col, $values);
        }

        // Intervalle de dates : ?du=2026-01-01&au=2026-12-31 sur la colonne de tri.
        $sort = (string) $request->query('sort', $def['sort'] ?? '-id');
        $sortCol = ltrim($sort, '-');
        $table = (new $model)->getTable();
        if (! \Schema::hasColumn($table, $sortCol)) {
            $sortCol = 'id';
        }
        if ($request->filled('du')) {
            $q->where($sortCol, '>=', $request->query('du'));
        }
        if ($request->filled('au')) {
            $q->where($sortCol, '<=', $request->query('au'));
        }

        return $q->orderBy($sortCol, str_starts_with($sort, '-') ? 'desc' : 'asc')->orderBy('id');
    }

    private function find(Request $request, array $def): ErpModel
    {
        /** @var class-string<ErpModel> $model */
        $model = $def['model'];

        $q = $model::query()->with($model::eagerRelations());
        if ($model::$listCounts) {
            $q->withCount($model::$listCounts);
        }

        return $q->findOrFail($request->route('id'));
    }

    private function reload(ErpModel $record, array $def): ErpModel
    {
        $model = $def['model'];
        $record->load($model::eagerRelations());
        if ($model::$listCounts) {
            $record->loadCount($model::$listCounts);
        }

        return $record;
    }

    private function validated(Request $request, array $def, bool $creating): array
    {
        /** @var class-string<ErpModel> $model */
        $model = $def['model'];
        $input = $model::resolveNameRefs($request->all());

        $rules = $def['rules'];
        if (! $creating) {
            // Mise à jour partielle : seuls les champs envoyés sont validés.
            $rules = array_map(fn ($r) => 'sometimes|'.$r, $rules);
        }

        return validator($input, $rules, [
            'exists' => 'La valeur du champ :attribute est inconnue.',
        ])->validate();
    }
}
