<?php

namespace App\Mail;

use App\Models\CampagneMailing;
use App\Models\Client;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CampagneMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public CampagneMailing $campagne, public Client $contact) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->personnaliser($this->campagne->sujet));
    }

    public function content(): Content
    {
        return new Content(htmlString: $this->html());
    }

    /** Variables disponibles : {{nom}}, {{contact}}, {{ville}}, {{secteur}}. */
    private function personnaliser(string $texte): string
    {
        return strtr($texte, [
            '{{nom}}' => e($this->contact->nom),
            '{{contact}}' => e($this->contact->contact ?? $this->contact->nom),
            '{{ville}}' => e((string) $this->contact->ville),
            '{{secteur}}' => e((string) $this->contact->secteur),
        ]);
    }

    private function html(): string
    {
        // Le contenu est saisi par un utilisateur authentifié : on retire scripts et gestionnaires d'événements.
        $corps = $this->personnaliser($this->campagne->contenu);
        $corps = preg_replace('#<(script|iframe|object|embed)[^>]*>.*?</\1>#is', '', $corps);
        $corps = preg_replace('/\son\w+\s*=\s*(".*?"|\'.*?\'|[^\s>]+)/i', '', $corps);
        if ($corps === strip_tags($corps)) {
            $corps = nl2br(e($corps));
        }
        $app = e(config('app.name'));

        return <<<HTML
        <div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#1A1A2E">
          <div style="background:#1C0E02;padding:18px 24px"><span style="color:#fff;font-weight:bold;font-size:18px">BOUA Group</span></div>
          <div style="padding:24px;line-height:1.6;font-size:14px">{$corps}</div>
          <div style="padding:12px 24px;font-size:11px;color:#6B7B6B;border-top:1px solid #E2E8E2">
            Vous recevez ce message car vous êtes en relation avec BOUA Group. Pour ne plus recevoir nos communications, répondez « STOP » à cet e-mail.<br>{$app}
          </div>
        </div>
        HTML;
    }
}
