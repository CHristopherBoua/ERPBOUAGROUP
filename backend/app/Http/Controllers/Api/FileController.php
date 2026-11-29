<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Dossier;
use App\Models\Fichier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Gestionnaire de fichiers : dossiers arborescents, téléversement, téléchargement,
 * corbeille (suppression douce) et statistiques d'utilisation du stockage.
 * Le disque utilisé est FILESYSTEM_DISK (local en dev, bucket S3/R2 sur Laravel Cloud).
 */
class FileController extends Controller
{
    /** Extensions refusées (exécutables / scripts). */
    private const BLOQUEES = ['php', 'phtml', 'phar', 'exe', 'bat', 'cmd', 'sh', 'js', 'msi', 'com', 'scr', 'jar', 'vbs', 'ps1', 'html', 'htm', 'svg'];

    public function browse(Request $request): JsonResponse
    {
        $dossierId = $request->query('dossier') ?: null;
        $dossier = $dossierId ? Dossier::findOrFail($dossierId) : null;
        $corbeille = $request->boolean('corbeille');
        $term = trim((string) $request->query('q'));

        $fichiers = $corbeille ? Fichier::onlyTrashed() : Fichier::query();
        $fichiers->with(Fichier::eagerRelations());
        if ($term) {
            $fichiers->where('nom', 'like', "%{$term}%");
        } elseif (! $corbeille) {
            $fichiers->where('dossier_id', $dossierId);
        }
        if ($type = $request->query('type')) {
            $fichiers->where('mime', 'like', match ($type) {
                'image' => 'image/%', 'video' => 'video/%', 'audio' => 'audio/%', 'pdf' => 'application/pdf',
                default => '%'.$type.'%',
            });
        }

        $dossiers = ($term || $corbeille) ? collect() : Dossier::where('parent_id', $dossierId)
            ->withCount(Dossier::$listCounts)->orderBy('nom')->get();

        return response()->json([
            'dossier' => $dossier,
            'chemin' => $dossier?->chemin() ?? [],
            'dossiers' => $dossiers,
            'fichiers' => $fichiers->latest()->limit(500)->get(),
        ]);
    }

    public function stats(): JsonResponse
    {
        $parType = Fichier::selectRaw("
            CASE
              WHEN mime LIKE 'image/%' THEN 'Images'
              WHEN mime LIKE 'video/%' THEN 'Vidéos'
              WHEN mime LIKE 'audio/%' THEN 'Audio'
              WHEN mime = 'application/pdf' THEN 'PDF'
              WHEN mime LIKE '%sheet%' OR mime LIKE '%excel%' OR mime LIKE '%csv%' THEN 'Tableurs'
              WHEN mime LIKE '%word%' OR mime LIKE '%document%' OR mime LIKE 'text/%' THEN 'Documents'
              WHEN mime LIKE '%zip%' OR mime LIKE '%compressed%' OR mime LIKE '%rar%' THEN 'Archives'
              ELSE 'Autres' END as categorie, COUNT(*) as nombre, SUM(taille) as taille")
            ->groupBy('categorie')->get();

        return response()->json([
            'utilise' => (int) Fichier::sum('taille'),
            'quota' => config('erp.storage_quota'),
            'nb_fichiers' => Fichier::count(),
            'nb_dossiers' => Dossier::count(),
            'corbeille' => (int) Fichier::onlyTrashed()->sum('taille'),
            'par_type' => $parType,
            'par_filiale' => Fichier::with('filiale')->selectRaw('filiale_id, SUM(taille) as taille, COUNT(*) as nombre')->groupBy('filiale_id')->get()
                ->map(fn ($r) => ['filiale' => $r->filiale?->nom ?? 'Non affecté', 'taille' => (int) $r->taille, 'nombre' => $r->nombre]),
            'recents' => Fichier::with(Fichier::eagerRelations())->latest()->limit(8)->get(),
            'disk' => config('filesystems.default'),
        ]);
    }

    public function createFolder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nom' => 'required|string|max:150|not_regex:/[\\\\\/:*?"<>|]/',
            'parent_id' => 'nullable|exists:dossiers,id',
            'filiale' => 'nullable|string',
            'module' => 'nullable|string|max:40',
        ]);
        $data = Dossier::resolveNameRefs($data);

        abort_if(Dossier::where('parent_id', $data['parent_id'] ?? null)->where('nom', $data['nom'])->exists(), 422, 'Un dossier porte déjà ce nom ici.');

        $dossier = Dossier::create($data + ['created_by' => $request->user()->id]);

        return response()->json(['data' => $dossier], 201);
    }

    public function renameFolder(Request $request, Dossier $dossier): JsonResponse
    {
        $data = $request->validate([
            'nom' => 'sometimes|string|max:150|not_regex:/[\\\\\/:*?"<>|]/',
            'parent_id' => 'sometimes|nullable|exists:dossiers,id',
        ]);
        if (array_key_exists('parent_id', $data) && $data['parent_id']) {
            // Empêche de déplacer un dossier dans lui-même ou un de ses descendants.
            $cible = Dossier::find($data['parent_id']);
            abort_if(collect($cible->chemin())->pluck('id')->contains($dossier->id), 422, 'Déplacement impossible.');
        }
        $dossier->update($data);

        return response()->json(['data' => $dossier]);
    }

    public function deleteFolder(Dossier $dossier): JsonResponse
    {
        abort_if($dossier->enfants()->exists() || $dossier->fichiers()->exists(), 422, 'Le dossier doit être vide.');
        $dossier->delete();

        return response()->json(['message' => 'Dossier supprimé']);
    }

    public function upload(Request $request): JsonResponse
    {
        $request->validate([
            'fichiers' => 'required|array|max:20',
            'fichiers.*' => 'file|max:'.(int) config('erp.max_upload_kb'),
            'dossier_id' => 'nullable|exists:dossiers,id',
            'module' => 'nullable|string|max:40',
        ]);

        $disk = config('filesystems.default');
        $dossier = $request->input('dossier_id') ? Dossier::find($request->input('dossier_id')) : null;
        $crees = [];

        foreach ($request->file('fichiers') as $file) {
            $ext = strtolower($file->getClientOriginalExtension());
            abort_if(in_array($ext, self::BLOQUEES, true), 422, "Type de fichier refusé : .{$ext}");

            $chemin = $file->storeAs('erp/'.now()->format('Y/m'), Str::uuid().($ext ? ".{$ext}" : ''), $disk);

            $crees[] = Fichier::create([
                'nom' => Str::limit($file->getClientOriginalName(), 250, ''),
                'dossier_id' => $dossier?->id,
                'disk' => $disk,
                'chemin' => $chemin,
                'mime' => $file->getMimeType(),
                'extension' => $ext,
                'taille' => $file->getSize(),
                'hash' => hash_file('sha256', $file->getRealPath()),
                'module' => $request->input('module') ?? $dossier?->module,
                'filiale_id' => $dossier?->filiale_id ?? $request->user()->filiale_id,
                'uploaded_by' => $request->user()->id,
            ])->load(Fichier::eagerRelations());
        }

        return response()->json(['data' => $crees], 201);
    }

    public function update(Request $request, Fichier $fichier): JsonResponse
    {
        $data = $request->validate([
            'nom' => 'sometimes|string|max:255',
            'dossier_id' => 'sometimes|nullable|exists:dossiers,id',
            'tags' => 'sometimes|nullable|array',
            'partage' => 'sometimes|boolean',
        ]);
        $fichier->update($data);

        return response()->json(['data' => $fichier->load(Fichier::eagerRelations())]);
    }

    public function download(Request $request, int $id): StreamedResponse
    {
        $fichier = Fichier::withTrashed()->findOrFail($id);
        abort_unless(Storage::disk($fichier->disk)->exists($fichier->chemin), 404, 'Fichier introuvable sur le stockage.');
        $fichier->increment('telechargements');

        $inline = $request->boolean('apercu') && preg_match('#^(image/(png|jpe?g|gif|webp)|application/pdf|text/plain)#', (string) $fichier->mime);

        return Storage::disk($fichier->disk)->response($fichier->chemin, $fichier->nom, [
            'Content-Type' => $fichier->mime ?? 'application/octet-stream',
            'X-Content-Type-Options' => 'nosniff',
        ], $inline ? 'inline' : 'attachment');
    }

    public function destroy(Fichier $fichier): JsonResponse
    {
        $fichier->delete(); // vers la corbeille

        return response()->json(['message' => 'Déplacé dans la corbeille']);
    }

    public function restore(int $id): JsonResponse
    {
        $fichier = Fichier::onlyTrashed()->findOrFail($id);
        $fichier->restore();

        return response()->json(['data' => $fichier]);
    }

    public function forceDelete(int $id): JsonResponse
    {
        $fichier = Fichier::onlyTrashed()->findOrFail($id);
        Storage::disk($fichier->disk)->delete($fichier->chemin);
        $fichier->forceDelete();

        return response()->json(['message' => 'Supprimé définitivement']);
    }
}
