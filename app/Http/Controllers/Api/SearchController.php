<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Contrat;
use App\Models\Courrier;
use App\Models\Employe;
use App\Models\Equipement;
use App\Models\Facture;
use App\Models\Fichier;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Recherche globale (barre Ctrl+K), limitée aux modules autorisés. */
class SearchController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $term = trim((string) $request->query('q'));
        if (mb_strlen($term) < 2) {
            return response()->json(['data' => []]);
        }

        $user = $request->user();
        $like = "%{$term}%";
        $results = [];

        $add = function (string $module, string $type, $items, callable $map) use (&$results, $user) {
            if ($user->canAccess($module)) {
                foreach ($items() as $item) {
                    $results[] = array_merge(['type' => $type, 'module' => $module], $map($item));
                }
            }
        };

        $add('rh', 'Employé', fn () => Employe::where(fn ($q) => $q->where('nom', 'like', $like)->orWhere('prenom', 'like', $like)
            ->orWhere('matricule', 'like', $like)->orWhere('poste', 'like', $like))->limit(6)->get(),
            fn ($e) => ['titre' => $e->nom_complet, 'sous_titre' => "{$e->poste} · {$e->matricule}", 'lien' => "/rh/employes/{$e->id}"]);

        $add('commercial', 'Contact', fn () => Client::where(fn ($q) => $q->where('nom', 'like', $like)->orWhere('contact', 'like', $like)
            ->orWhere('email', 'like', $like))->limit(6)->get(),
            fn ($c) => ['titre' => $c->nom, 'sous_titre' => trim("{$c->type} · {$c->contact}"), 'lien' => '/secretariat/contacts?q='.urlencode($c->nom)]);

        $add('finance', 'Facture', fn () => Facture::with('client')->where('numero', 'like', $like)->orWhere('description', 'like', $like)->limit(5)->get(),
            fn ($f) => ['titre' => $f->numero, 'sous_titre' => $f->client?->nom.' · '.number_format($f->montant_ttc, 0, ',', ' ').' '.$f->devise, 'lien' => '/finance/facturation/clients?q='.urlencode($f->numero)]);

        $add('juridique', 'Contrat', fn () => Contrat::where('reference', 'like', $like)->orWhere('titre', 'like', $like)->orWhere('partie', 'like', $like)->limit(5)->get(),
            fn ($c) => ['titre' => $c->titre, 'sous_titre' => "{$c->reference} · {$c->partie}", 'lien' => '/juridique/contrats?q='.urlencode($c->reference)]);

        $add('support_it', 'Ticket', fn () => Ticket::where('reference', 'like', $like)->orWhere('titre', 'like', $like)->limit(5)->get(),
            fn ($t) => ['titre' => $t->titre, 'sous_titre' => "{$t->reference} · {$t->statut}", 'lien' => '/support/tickets?q='.urlencode($t->reference)]);

        $add('support_it', 'Équipement', fn () => Equipement::where('nom', 'like', $like)->orWhere('numero_serie', 'like', $like)->orWhere('ip', 'like', $like)->limit(4)->get(),
            fn ($e) => ['titre' => $e->nom, 'sous_titre' => trim("{$e->type} · {$e->utilisateur}"), 'lien' => '/support/parc?q='.urlencode($e->nom)]);

        $add('secretariat', 'Courrier', fn () => Courrier::where('reference', 'like', $like)->orWhere('objet', 'like', $like)->limit(4)->get(),
            fn ($c) => ['titre' => $c->objet, 'sous_titre' => $c->reference, 'lien' => '/secretariat/courrier?q='.urlencode($c->reference)]);

        $add('stockage', 'Fichier', fn () => Fichier::where('nom', 'like', $like)->limit(6)->get(),
            fn ($f) => ['titre' => $f->nom, 'sous_titre' => $this->size($f->taille), 'lien' => '/stockage/fichiers?dossier='.($f->dossier_id ?? '')]);

        return response()->json(['data' => $results]);
    }

    private function size(int $bytes): string
    {
        $u = ['o', 'Ko', 'Mo', 'Go'];
        $i = 0;
        while ($bytes >= 1024 && $i < 3) {
            $bytes /= 1024;
            $i++;
        }

        return round($bytes, 1).' '.$u[$i];
    }
}
