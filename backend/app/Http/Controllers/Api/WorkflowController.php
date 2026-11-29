<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\EnvoyerCampagne;
use App\Mail\CampagneMail;
use App\Models\CampagneMailing;
use App\Models\Conge;
use App\Models\Contrat;
use App\Models\NoeudReseau;
use App\Models\Ticket;
use App\Models\User;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

/** Actions métier qui vont au-delà du CRUD. */
class WorkflowController extends Controller
{
    // ─── RH : validation des congés ──────────────────────────────────

    public function decideConge(Request $request, Conge $conge): JsonResponse
    {
        $data = $request->validate(['decision' => 'required|in:approuve,refuse', 'commentaire' => 'nullable|string|max:500']);
        abort_unless($conge->statut === 'en_attente', 422, 'Cette demande a déjà été traitée.');

        DB::transaction(function () use ($conge, $data, $request) {
            $conge->update([
                'statut' => $data['decision'],
                'valide_par' => $request->user()->id,
                'valide_at' => now(),
            ]);
            if ($data['decision'] === 'approuve') {
                $conge->employe()->increment('conges_pris', $conge->jours);
            }
        });

        $conge->load('employe.user');
        if ($u = $conge->employe?->user) {
            $ok = $data['decision'] === 'approuve';
            Notifier::send($u, $ok ? 'Congé approuvé' : 'Congé refusé',
                "Votre demande du {$conge->date_debut} au {$conge->date_fin}".(! empty($data['commentaire']) ? " — {$data['commentaire']}" : ''),
                $ok ? 'succes' : 'alerte', '/self-service');
        }

        return response()->json(['data' => $conge->fresh(Conge::eagerRelations())]);
    }

    // ─── Support IT : commentaires & affectation ─────────────────────

    public function ticketShow(Ticket $ticket): JsonResponse
    {
        return response()->json(['data' => array_merge(
            $ticket->load(Ticket::eagerRelations())->toArray(),
            ['commentaires' => $ticket->commentaires()->with('user')->get(), 'equipement' => $ticket->equipement]
        )]);
    }

    public function ticketComment(Request $request, Ticket $ticket): JsonResponse
    {
        $data = $request->validate(['contenu' => 'required|string|max:5000', 'interne' => 'boolean']);
        $c = $ticket->commentaires()->create($data + ['user_id' => $request->user()->id]);

        $dest = collect([$ticket->demandeur_id, $ticket->assigne_id])->filter()->reject(fn ($id) => $id === $request->user()->id)->unique();
        if (! ($data['interne'] ?? false) && $dest->isNotEmpty()) {
            Notifier::send($dest->all(), "Nouveau commentaire sur {$ticket->reference}", Str::limit($data['contenu'], 120), 'info', '/support/tickets');
        }

        return response()->json(['data' => $c->load('user')], 201);
    }

    public function ticketAssign(Request $request, Ticket $ticket): JsonResponse
    {
        $data = $request->validate(['assigne_id' => 'nullable|exists:users,id']);
        $ticket->update(['assigne_id' => $data['assigne_id'], 'statut' => $ticket->statut === 'ouvert' ? 'en_cours' : $ticket->statut]);
        if ($data['assigne_id']) {
            Notifier::send($data['assigne_id'], "Ticket {$ticket->reference} vous est assigné", $ticket->titre,
                $ticket->priorite === 'critique' ? 'critique' : 'info', '/support/tickets');
        }

        return response()->json(['data' => $ticket->fresh(Ticket::eagerRelations())]);
    }

    /** Techniciens pouvant recevoir un ticket. */
    public function techniciens(): JsonResponse
    {
        return response()->json(['data' => User::where('actif', true)->whereNull('parent_id')->orderBy('name')->get()
            ->filter(fn ($u) => $u->canAccess('support_it'))->values()->map(fn ($u) => ['id' => $u->id, 'name' => $u->name])]);
    }

    // ─── Juridique : changement d'étape ──────────────────────────────

    public function contratStatut(Request $request, Contrat $contrat): JsonResponse
    {
        $data = $request->validate(['statut' => 'required|in:brouillon,revue,negociation,signature,actif,expire,resilie', 'commentaire' => 'nullable|string|max:500']);
        $contrat->statut = $data['statut'];
        if ($data['statut'] === 'actif' && ! $contrat->date_signature) {
            $contrat->date_signature = now()->toDateString();
        }
        $contrat->save();

        if (! empty($data['commentaire'])) {
            $h = $contrat->historique;
            $h[array_key_last($h)]['commentaire'] = $data['commentaire'];
            $contrat->historique = $h;
            $contrat->saveQuietly();
        }

        return response()->json(['data' => $contrat->fresh(['filiale', 'client'])]);
    }

    // ─── Mailing ─────────────────────────────────────────────────────

    public function campagneApercu(CampagneMailing $campagne): JsonResponse
    {
        $q = $campagne->destinataires();

        return response()->json([
            'nb_destinataires' => (clone $q)->count(),
            'exemples' => (clone $q)->limit(10)->get(['id', 'nom', 'contact', 'email', 'type', 'ville']),
        ]);
    }

    public function campagneTest(Request $request, CampagneMailing $campagne): JsonResponse
    {
        $contact = $campagne->destinataires()->first() ?? new \App\Models\Client(['nom' => 'Contact test', 'contact' => $request->user()->name]);
        Mail::to($request->user()->email)->send(new CampagneMail($campagne, $contact));

        return response()->json(['message' => "E-mail de test envoyé à {$request->user()->email}"]);
    }

    public function campagneEnvoyer(CampagneMailing $campagne): JsonResponse
    {
        abort_if(in_array($campagne->statut, ['envoi_en_cours', 'envoyee'], true), 422, 'Campagne déjà envoyée.');
        $n = $campagne->destinataires()->count();
        abort_if($n === 0, 422, 'Aucun destinataire ne correspond au segment.');

        $campagne->update(['statut' => 'programmee', 'nb_destinataires' => $n]);
        EnvoyerCampagne::dispatch($campagne->id);

        return response()->json(['message' => "Envoi lancé vers {$n} contact(s).", 'data' => $campagne->fresh()]);
    }

    // ─── Réseau : vérification immédiate & jeton d'agent ─────────────

    public function noeudVerifier(NoeudReseau $noeud): JsonResponse
    {
        $noeud->verifier();

        return response()->json(['data' => $noeud->fresh()]);
    }

    public function noeudToken(NoeudReseau $noeud): JsonResponse
    {
        $token = Str::random(48);
        $noeud->forceFill(['agent_token' => hash('sha256', $token)])->save();

        // Le jeton n'est affiché qu'une seule fois.
        return response()->json(['token' => $token]);
    }
}
