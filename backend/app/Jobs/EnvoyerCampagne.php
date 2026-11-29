<?php

namespace App\Jobs;

use App\Mail\CampagneMail;
use App\Models\CampagneMailing;
use App\Services\Notifier;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** Envoi d'une campagne de mailing, contact par contact, dans la file d'attente. */
class EnvoyerCampagne implements ShouldQueue
{
    use Queueable;

    public int $timeout = 1800;

    public function __construct(public int $campagneId) {}

    public function handle(): void
    {
        $campagne = CampagneMailing::findOrFail($this->campagneId);
        if ($campagne->statut === 'envoyee') {
            return; // idempotent : une campagne n'est jamais renvoyée deux fois
        }

        $campagne->update(['statut' => 'envoi_en_cours', 'nb_envoyes' => 0, 'nb_echecs' => 0]);
        $envoyes = 0;
        $echecs = 0;

        $campagne->destinataires()->orderBy('id')->chunkById(100, function ($contacts) use ($campagne, &$envoyes, &$echecs) {
            foreach ($contacts as $contact) {
                try {
                    Mail::to($contact->email, $contact->contact ?? $contact->nom)->send(new CampagneMail($campagne, $contact));
                    $envoyes++;
                } catch (Throwable $e) {
                    $echecs++;
                    Log::warning("Mailing {$campagne->id} → {$contact->email} : ".$e->getMessage());
                }
            }
            $campagne->update(['nb_envoyes' => $envoyes, 'nb_echecs' => $echecs]);
        });

        $campagne->update(['statut' => 'envoyee', 'envoyee_le' => now()]);

        if ($campagne->created_by) {
            Notifier::send($campagne->created_by, "Campagne « {$campagne->nom} » envoyée",
                "{$envoyes} e-mail(s) envoyé(s), {$echecs} échec(s).", $echecs ? 'alerte' : 'succes', '/secretariat/mailing');
        }
    }
}
