<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appel;
use App\Models\Conge;
use App\Models\Pointage;
use App\Models\RendezVous;
use App\Models\Ticket;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Self-service : les actions les plus fréquentes de chaque collaborateur,
 * accessibles quel que soit son rôle (pointer, demander un congé, ouvrir un ticket).
 */
class SelfServiceController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        $employe = $user->employe;

        return response()->json([
            'employe' => $employe?->load('filiale'),
            'pointage_du_jour' => $employe ? Pointage::where('employe_id', $employe->id)->where('date', now()->toDateString())->first() : null,
            'mes_conges' => $employe ? Conge::with(Conge::eagerRelations())->where('employe_id', $employe->id)->latest('date_demande')->limit(10)->get() : [],
            'solde_conges' => $employe ? max(0, $employe->solde_conge - $employe->conges_pris) : null,
            'mes_tickets' => Ticket::with(Ticket::eagerRelations())->where('demandeur_id', $user->id)->latest()->limit(10)->get(),
            'mes_rendez_vous' => RendezVous::where('user_id', $user->id)->where('debut', '>=', now()->startOfDay())->orderBy('debut')->limit(5)->get(),
            'mes_rappels' => Appel::where('user_id', $user->id)->whereNotNull('rappel_le')->where('rappel_le', '>=', now()->startOfDay())->orderBy('rappel_le')->limit(5)->get(),
        ]);
    }

    public function pointer(Request $request): JsonResponse
    {
        $employe = $request->user()->employe;
        abort_unless($employe, 422, "Votre compte n'est rattaché à aucune fiche employé. Contactez les RH.");

        $request->validate(['mode' => 'nullable|in:Web,Mobile GPS', 'site' => 'nullable|string|max:120']);
        $heure = now()->format('H:i');

        $p = Pointage::firstOrNew(['employe_id' => $employe->id, 'date' => now()->toDateString()]);
        if (! $p->exists || ! $p->entree) {
            $debut = now()->setTime(8, 0);
            $p->fill([
                'entree' => $heure,
                'mode' => $request->input('mode', 'Web'),
                'site' => $request->input('site', $employe->site),
                'statut' => 'en_cours',
                'retard' => max(0, (int) $debut->diffInMinutes(now(), false)),
            ]);
            $action = 'entrée';
        } elseif (! $p->sortie) {
            $p->sortie = $heure;
            $action = 'sortie';
        } else {
            abort(422, 'Entrée et sortie déjà enregistrées aujourd\'hui.');
        }
        $p->save();

        return response()->json(['data' => $p->fresh(Pointage::eagerRelations()), 'message' => "Pointage {$action} enregistré à {$heure}"]);
    }

    public function demanderConge(Request $request): JsonResponse
    {
        $employe = $request->user()->employe;
        abort_unless($employe, 422, "Votre compte n'est rattaché à aucune fiche employé. Contactez les RH.");

        $data = $request->validate([
            'type' => 'required|in:Annuel,Maladie,Maternité,Paternité,Sans solde,Formation,RTT',
            'date_debut' => 'required|date|after_or_equal:today',
            'date_fin' => 'required|date|after_or_equal:date_debut',
            'motif' => 'nullable|string|max:500',
        ]);

        $conge = Conge::create($data + ['employe_id' => $employe->id, 'statut' => 'en_attente']);
        Notifier::toModule('rh', 'Nouvelle demande de congé', "{$employe->nom_complet} — {$conge->type}, {$conge->jours} jour(s) à partir du {$conge->date_debut}", 'info', '/rh/conges');

        return response()->json(['data' => $conge->fresh(Conge::eagerRelations())], 201);
    }

    public function ouvrirTicket(Request $request): JsonResponse
    {
        $data = $request->validate([
            'titre' => 'required|string|max:200',
            'description' => 'nullable|string|max:5000',
            'categorie' => 'required|in:materiel,logiciel,reseau,messagerie,acces,impression,telephonie,securite,autre',
            'priorite' => 'in:basse,normale,haute,critique',
        ]);

        $ticket = Ticket::create($data + ['filiale_id' => $request->user()->filiale_id, 'statut' => 'ouvert']);
        Notifier::toModule('support_it', "Nouveau ticket {$ticket->reference}", $ticket->titre,
            $ticket->priorite === 'critique' ? 'critique' : 'info', '/support/tickets');

        return response()->json(['data' => $ticket->fresh(Ticket::eagerRelations())], 201);
    }
}
