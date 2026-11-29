<?php

namespace Database\Seeders;

use App\Models\Appel;
use App\Models\CampagneMailing;
use App\Models\Client;
use App\Models\Contrat;
use App\Models\Courrier;
use App\Models\Equipement;
use App\Models\Filiale;
use App\Models\Litige;
use App\Models\Maintenance;
use App\Models\NoeudReseau;
use App\Models\RendezVous;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Exemples pour les nouveaux modules (appels, secrétariat, juridique, support IT).
 * Activé uniquement avec ERP_SEED_DEMO=true — à laisser désactivé en production.
 */
class DemoModulesSeeder extends Seeder
{
    public function run(): void
    {
        if (Contrat::exists()) {
            return;
        }

        $f = Filiale::pluck('id', 'nom');
        $c = Client::pluck('id', 'nom');
        $admin = User::where('role', 'super_admin')->value('id');
        $tech = User::where('role', 'it_support')->value('id') ?? User::where('role', 'sysadmin')->value('id') ?? $admin;
        $day = fn (int $d, string $h = '10:00') => now()->addDays($d)->format('Y-m-d').' '.$h.':00';

        // ─── Juridique ────────────────────────────────────────────
        $contrats = [
            ['CT-2026-001', 'Contrat cadre maintenance industrielle', 'prestation', 'SIFCA Groupe', 'Industrie', 88000000, -320, 45, 'actif', true, 60],
            ['CT-2026-002', 'Licence plateforme Mobile Banking', 'licence', 'SGBCI', 'Fintech', 285000000, -200, 165, 'actif', false, 90],
            ['CT-2026-003', 'Bail siège social — Plateau', 'bail', 'SCI Abidjan Immo', 'BOUA Group', 144000000, -700, 12, 'actif', true, 90],
            ['CT-2026-004', 'Fourniture pompes centrifuges 2027', 'fourniture', 'PETROCI', 'Distribution', 320000000, null, null, 'negociation', false, 30],
            ['CT-2026-005', 'Accord de confidentialité — projet KYC', 'confidentialite', 'Ecobank CI', 'Fintech', null, -15, 715, 'signature', false, 0],
            ['CT-2026-006', 'Formation cybersécurité équipes IT', 'prestation', 'Orange CI', 'Technologies & Digital', 28000000, -60, -5, 'actif', false, 15],
        ];
        foreach ($contrats as [$ref, $titre, $type, $partie, $fil, $montant, $debut, $fin, $statut, $auto, $preavis]) {
            Contrat::create([
                'reference' => $ref, 'titre' => $titre, 'type' => $type, 'partie' => $partie, 'client_id' => $c[$partie] ?? null,
                'filiale_id' => $f[$fil] ?? null, 'montant' => $montant, 'date_debut' => $debut !== null ? now()->addDays($debut)->toDateString() : null,
                'date_fin' => $fin !== null ? now()->addDays($fin)->toDateString() : null, 'date_signature' => $debut !== null ? now()->addDays($debut - 5)->toDateString() : null,
                'renouvellement_auto' => $auto, 'preavis_jours' => $preavis, 'statut' => $statut, 'responsable' => 'Direction Juridique',
                'clauses' => ['Résiliation anticipée avec préavis', 'Pénalités de retard', 'Juridiction : Tribunal de Commerce d\'Abidjan'],
            ]);
        }
        Litige::create(['reference' => 'LT-2026-001', 'titre' => 'Recouvrement facture SGBCI', 'type' => 'commercial', 'partie_adverse' => 'SGBCI',
            'avocat' => 'Cabinet Kouassi & Associés', 'juridiction' => "Tribunal de Commerce d'Abidjan", 'montant_en_jeu' => 75000000,
            'statut' => 'en_cours', 'prochaine_audience' => now()->addDays(5)->toDateString(), 'filiale_id' => $f['Fintech'] ?? null]);
        Litige::create(['reference' => 'LT-2026-002', 'titre' => 'Contestation licenciement — ex-agent logistique', 'type' => 'social',
            'avocat' => 'Me Diabaté', 'juridiction' => "Tribunal du Travail d'Abidjan", 'montant_en_jeu' => 12000000, 'statut' => 'audience',
            'prochaine_audience' => now()->addDays(21)->toDateString(), 'filiale_id' => $f['Distribution'] ?? null]);

        // ─── Secrétariat ──────────────────────────────────────────
        $courriers = [
            ['entrant', 'Lettre', 'Convocation assemblée générale CCI-CI', 'CCI Côte d\'Ivoire', 'Direction Générale', -2, 'haute', 'en_traitement'],
            ['entrant', 'Facture', 'Facture électricité siège — octobre', 'CIE', 'Finance', -4, 'normale', 'traite'],
            ['sortant', 'Lettre', 'Réponse appel d\'offres équipements PETROCI', 'BOUA Distribution', 'PETROCI', -1, 'urgente', 'traite'],
            ['entrant', 'Recommandé', 'Mise en demeure — retard de livraison', 'SUCAF CI', 'Juridique', 0, 'urgente', 'recu'],
            ['interne', 'Note de service', 'Calendrier des congés de fin d\'année', 'DRH', 'Tout le personnel', -6, 'normale', 'archive'],
        ];
        foreach ($courriers as [$sens, $type, $objet, $exp, $dest, $d, $prio, $statut]) {
            Courrier::create(['sens' => $sens, 'type' => $type, 'objet' => $objet, 'expediteur' => $exp, 'destinataire' => $dest,
                'date_reception' => now()->addDays($d)->toDateString(), 'priorite' => $prio, 'statut' => $statut,
                'echeance' => in_array($statut, ['recu', 'en_traitement']) ? now()->addDays(3)->toDateString() : null, 'filiale_id' => $f['BOUA Group'] ?? null]);
        }
        RendezVous::create(['titre' => 'Comité de direction hebdomadaire', 'type' => 'reunion', 'debut' => $day(1, '09:00'), 'fin' => $day(1, '11:00'),
            'lieu' => 'Salle du conseil — Siège', 'participants' => ['Kouassi ATTA', 'Aminata DIALLO', 'Serge KONAN', 'Jean-Pierre ASSI'], 'statut' => 'confirme', 'user_id' => $admin]);
        RendezVous::create(['titre' => 'Négociation contrat pompes 2027', 'type' => 'rendez_vous', 'debut' => $day(2, '15:00'), 'fin' => $day(2, '16:30'),
            'lieu' => 'PETROCI — Plateau', 'client_id' => $c['PETROCI'] ?? null, 'participants' => ['Thierry GNAGNE'], 'statut' => 'planifie', 'user_id' => $admin]);
        RendezVous::create(['titre' => 'Point visio filiale Fintech', 'type' => 'visio', 'debut' => $day(3, '11:00'), 'fin' => $day(3, '12:00'),
            'participants' => ['Marie KONÉ', 'Adèle ASSOUAN'], 'statut' => 'planifie', 'user_id' => $admin]);
        CampagneMailing::create(['nom' => 'Vœux de fin d\'année clients', 'sujet' => 'BOUA Group vous souhaite de belles fêtes, {{contact}}',
            'contenu' => "Bonjour {{contact}},\n\nToute l'équipe BOUA Group vous remercie pour votre confiance en ".now()->year." et vous souhaite d'excellentes fêtes de fin d'année.\n\nCordialement,\nLa Direction Générale",
            'segment' => ['type' => ['client']], 'statut' => 'brouillon', 'created_by' => $admin]);

        // ─── Appels & visio ───────────────────────────────────────
        $appels = [
            ['sortant', 'telephone', 'termine', 'Amara TOURÉ', '+225 27 21 50 60 70', 'PETROCI', 'Relance devis DV-2026-0086', -1, 540],
            ['entrant', 'telephone', 'manque', 'Ibrahim KEITA', '+225 27 23 40 50 60', "MTN Côte d'Ivoire", 'Demande de rappel', 0, 0],
            ['entrant', 'voip', 'termine', 'Konan DIALLO', '+225 27 20 30 40 50', 'SGBCI', 'Point facture en retard', -2, 780],
            ['sortant', 'visio', 'termine', 'Minata KOUYATÉ', null, 'Ecobank CI', 'Cadrage audit stratégique', -3, 2700],
            ['sortant', 'telephone', 'messagerie', 'Awa DIARRA', '+225 27 25 60 70 80', 'SUCAF CI', 'Suivi proposition ERP', -1, 0],
        ];
        foreach ($appels as [$dir, $canal, $statut, $nom, $num, $cl, $objet, $d, $duree]) {
            Appel::create(['direction' => $dir, 'canal' => $canal, 'statut' => $statut, 'contact_nom' => $nom, 'numero' => $num,
                'client_id' => $c[$cl] ?? null, 'objet' => $objet, 'debut' => $day($d, '10:30'), 'duree_secondes' => $duree, 'user_id' => $admin,
                'rappel_le' => $statut === 'manque' ? $day(1, '09:30') : null]);
        }

        // ─── Support informatique ─────────────────────────────────
        $eqs = [
            ['SRV-AD-01', 'serveur', 'Dell', 'PowerEdge R650', 'Salle serveurs', '10.0.0.10', 'Windows Server 2022', 'en_service', 400],
            ['SRV-FILES-01', 'serveur', 'HPE', 'ProLiant DL380', 'Salle serveurs', '10.0.0.11', 'Ubuntu 24.04', 'en_service', 20],
            ['PC-DG-01', 'portable', 'Lenovo', 'ThinkPad X1 Carbon', 'Bureau DG', null, 'Windows 11', 'en_service', 210],
            ['IMP-RH-01', 'imprimante', 'HP', 'LaserJet Pro M404', 'Étage RH', '10.0.1.50', null, 'en_panne', -30],
            ['PC-COMPTA-03', 'ordinateur', 'HP', 'EliteDesk 800', 'Service comptable', null, 'Windows 11', 'en_maintenance', 90],
        ];
        $eqIds = [];
        foreach ($eqs as [$nom, $type, $marque, $modele, $loc, $ip, $os, $statut, $garantie]) {
            $eqIds[$nom] = Equipement::create(['nom' => $nom, 'type' => $type, 'marque' => $marque, 'modele' => $modele, 'localisation' => $loc,
                'ip' => $ip, 'systeme' => $os, 'statut' => $statut, 'numero_serie' => strtoupper(substr(md5($nom), 0, 10)),
                'date_achat' => now()->subYears(2)->toDateString(), 'garantie_fin' => now()->addDays($garantie)->toDateString(),
                'filiale_id' => $f['BOUA Group'] ?? null])->id;
        }
        $tickets = [
            ['Imprimante RH hors service', 'materiel', 'haute', 'en_cours', 'IMP-RH-01', 'Bourrage papier récurrent puis erreur 49.'],
            ['Accès VPN impossible depuis San Pedro', 'reseau', 'critique', 'ouvert', null, 'Le chef de chantier ne peut plus se connecter au VPN.'],
            ['Création compte messagerie nouvel arrivant', 'messagerie', 'normale', 'resolu', null, 'Compte pour le stagiaire Data Analyst.'],
            ['Lenteur ERP comptabilité', 'logiciel', 'normale', 'en_attente', 'PC-COMPTA-03', 'Le poste met plusieurs minutes à démarrer.'],
        ];
        foreach ($tickets as [$titre, $cat, $prio, $statut, $eq, $desc]) {
            Ticket::create(['titre' => $titre, 'categorie' => $cat, 'priorite' => $prio, 'statut' => $statut, 'description' => $desc,
                'equipement_id' => $eq ? $eqIds[$eq] : null, 'demandeur_id' => $admin, 'assigne_id' => $statut === 'ouvert' ? null : $tech,
                'filiale_id' => $f['BOUA Group'] ?? null]);
        }

        // Nœuds réseau : seuls les services publics sont surveillés d'office ; les équipements
        // internes sont à activer une fois l'agent installé ou l'accès réseau ouvert.
        $noeuds = [
            ['DNS public Cloudflare', 'autre', '1.1.1.1', 443, 'Internet', true],
            ['DNS public Google', 'autre', '8.8.8.8', 53, 'Internet', true],
            ['Pare-feu siège', 'firewall', '10.0.0.1', 443, 'Salle serveurs — Siège', false],
            ['Switch cœur de réseau', 'switch', '10.0.0.2', 22, 'Salle serveurs — Siège', false],
            ['Serveur de fichiers', 'nas', '10.0.0.11', 445, 'Salle serveurs — Siège', false],
            ['Routeur site San Pedro', 'routeur', '10.20.0.1', 443, 'San Pedro — Chantier A', false],
        ];
        foreach ($noeuds as [$nom, $type, $ip, $port, $loc, $surv]) {
            NoeudReseau::create(['nom' => $nom, 'type' => $type, 'ip' => $ip, 'port' => $port, 'emplacement' => $loc,
                'surveille' => $surv, 'filiale_id' => $f['BOUA Group'] ?? null]);
        }

        Maintenance::create(['equipement_id' => $eqIds['SRV-AD-01'], 'titre' => 'Mises à jour de sécurité mensuelles', 'type' => 'mise_a_jour',
            'date_prevue' => now()->addDays(4)->toDateString(), 'technicien' => 'Équipe infra', 'statut' => 'planifiee']);
        Maintenance::create(['equipement_id' => $eqIds['SRV-FILES-01'], 'titre' => 'Test de restauration des sauvegardes', 'type' => 'sauvegarde',
            'date_prevue' => now()->subDays(2)->toDateString(), 'technicien' => 'Équipe infra', 'statut' => 'planifiee']);
        Maintenance::create(['equipement_id' => $eqIds['IMP-RH-01'], 'titre' => 'Remplacement unité de fusion', 'type' => 'corrective',
            'date_prevue' => now()->addDay()->toDateString(), 'technicien' => 'Prestataire HP', 'statut' => 'planifiee', 'cout' => 185000]);

        $this->command?->info('Exemples des nouveaux modules créés.');
    }
}
