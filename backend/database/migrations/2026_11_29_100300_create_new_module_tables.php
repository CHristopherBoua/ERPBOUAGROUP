<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // ─── Stockage & gestionnaire de fichiers ──────────────────────
        Schema::create('dossiers', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 150);
            $table->foreignId('parent_id')->nullable()->constrained('dossiers')->cascadeOnDelete();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('module', 40)->nullable(); // dossier lié à un module (juridique, rh...)
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('partage')->default(true);
            $table->timestamps();
            $table->unique(['parent_id', 'nom']);
        });

        Schema::create('fichiers', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 255);
            $table->foreignId('dossier_id')->nullable()->constrained('dossiers')->nullOnDelete();
            $table->string('disk', 30);
            $table->string('chemin', 500);
            $table->string('mime', 150)->nullable();
            $table->string('extension', 20)->nullable();
            $table->unsignedBigInteger('taille')->default(0);
            $table->string('hash', 64)->nullable();
            $table->json('tags')->nullable();
            $table->string('module', 40)->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('partage')->default(true);
            $table->unsignedInteger('telechargements')->default(0);
            $table->timestamps();
            $table->softDeletes(); // corbeille
        });

        // ─── Appels & visio ───────────────────────────────────────────
        Schema::create('appels', function (Blueprint $table) {
            $table->id();
            $table->string('direction', 10); // entrant, sortant
            $table->string('canal', 12); // telephone, voip, visio
            $table->string('statut', 20)->default('termine')->index();
            $table->string('contact_nom', 150);
            $table->string('numero', 40)->nullable();
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('objet', 200)->nullable();
            $table->dateTime('debut')->index();
            $table->unsignedInteger('duree_secondes')->default(0);
            $table->text('notes')->nullable();
            $table->string('lien_visio', 255)->nullable();
            $table->json('participants')->nullable();
            $table->dateTime('rappel_le')->nullable();
            $table->timestamps();
        });

        // ─── Secrétariat & assistance direction ───────────────────────
        Schema::create('courriers', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 40)->unique();
            $table->string('sens', 10)->index(); // entrant, sortant, interne
            $table->string('type', 60)->nullable();
            $table->string('objet', 255);
            $table->string('expediteur', 150)->nullable();
            $table->string('destinataire', 150)->nullable();
            $table->date('date_reception');
            $table->string('priorite', 10)->default('normale');
            $table->string('statut', 20)->default('recu');
            $table->string('affecte_a', 150)->nullable();
            $table->date('echeance')->nullable();
            $table->foreignId('fichier_id')->nullable()->constrained('fichiers')->nullOnDelete();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('rendez_vous', function (Blueprint $table) {
            $table->id();
            $table->string('titre', 200);
            $table->string('type', 20)->default('reunion');
            $table->dateTime('debut')->index();
            $table->dateTime('fin')->nullable();
            $table->string('lieu', 150)->nullable();
            $table->json('participants')->nullable();
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('statut', 20)->default('planifie');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('campagnes_mailing', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 150);
            $table->string('sujet', 200);
            $table->longText('contenu');
            $table->json('segment')->nullable(); // filtres : type, secteur, ville, tags
            $table->string('statut', 20)->default('brouillon');
            $table->dateTime('programmee_le')->nullable();
            $table->dateTime('envoyee_le')->nullable();
            $table->unsignedInteger('nb_destinataires')->default(0);
            $table->unsignedInteger('nb_envoyes')->default(0);
            $table->unsignedInteger('nb_echecs')->default(0);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // ─── Juridique ────────────────────────────────────────────────
        Schema::create('contrats', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 40)->unique();
            $table->string('titre', 200);
            $table->string('type', 30)->index();
            $table->string('partie', 150);
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->decimal('montant', 18, 2)->nullable();
            $table->string('devise', 8)->default('FCFA');
            $table->date('date_signature')->nullable();
            $table->date('date_debut')->nullable();
            $table->date('date_fin')->nullable()->index();
            $table->boolean('renouvellement_auto')->default(false);
            $table->unsignedInteger('preavis_jours')->default(30);
            $table->string('statut', 20)->default('brouillon')->index();
            $table->string('responsable', 120)->nullable();
            $table->foreignId('fichier_id')->nullable()->constrained('fichiers')->nullOnDelete();
            $table->json('clauses')->nullable();
            $table->json('historique')->nullable(); // étapes du workflow
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('litiges', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 40)->unique();
            $table->string('titre', 200);
            $table->string('type', 20)->default('commercial');
            $table->string('partie_adverse', 150)->nullable();
            $table->string('avocat', 150)->nullable();
            $table->string('juridiction', 150)->nullable();
            $table->decimal('montant_en_jeu', 18, 2)->nullable();
            $table->string('statut', 20)->default('ouvert');
            $table->date('prochaine_audience')->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // ─── Support informatique ─────────────────────────────────────
        Schema::create('equipements', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 150);
            $table->string('type', 20)->index();
            $table->string('numero_serie', 80)->nullable()->unique();
            $table->string('marque', 80)->nullable();
            $table->string('modele', 80)->nullable();
            $table->string('utilisateur', 150)->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('localisation', 150)->nullable();
            $table->string('ip', 45)->nullable();
            $table->string('mac', 20)->nullable();
            $table->string('systeme', 80)->nullable();
            $table->string('statut', 20)->default('en_service')->index();
            $table->date('date_achat')->nullable();
            $table->date('garantie_fin')->nullable();
            $table->decimal('valeur', 15, 2)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 20)->unique();
            $table->string('titre', 200);
            $table->text('description')->nullable();
            $table->string('categorie', 20)->default('autre')->index();
            $table->string('priorite', 10)->default('normale')->index();
            $table->string('statut', 20)->default('ouvert')->index();
            $table->foreignId('demandeur_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('assigne_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('equipement_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->dateTime('echeance_sla')->nullable();
            $table->dateTime('pris_en_charge_at')->nullable();
            $table->dateTime('resolu_at')->nullable();
            $table->text('resolution')->nullable();
            $table->timestamps();
        });

        Schema::create('ticket_commentaires', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->text('contenu');
            $table->boolean('interne')->default(false);
            $table->timestamps();
        });

        Schema::create('noeuds_reseau', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 120);
            $table->string('type', 20);
            $table->string('ip', 255); // IP ou nom d'hôte
            $table->unsignedInteger('port')->nullable(); // port testé (TCP)
            $table->string('emplacement', 150)->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->boolean('surveille')->default(true);
            $table->string('statut', 20)->default('inconnu'); // en_ligne, degrade, hors_ligne, inconnu
            $table->unsignedInteger('latence_ms')->nullable();
            $table->decimal('cpu', 5, 2)->nullable();
            $table->decimal('ram', 5, 2)->nullable();
            $table->decimal('disque', 5, 2)->nullable();
            $table->unsignedBigInteger('trafic_entrant')->nullable(); // octets/s
            $table->unsignedBigInteger('trafic_sortant')->nullable();
            $table->unsignedBigInteger('uptime_secondes')->nullable();
            $table->dateTime('derniere_verification')->nullable();
            $table->string('agent_token', 80)->nullable()->unique(); // jeton de l'agent de métriques
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('metriques_reseau', function (Blueprint $table) {
            $table->id();
            $table->foreignId('noeud_reseau_id')->constrained('noeuds_reseau')->cascadeOnDelete();
            $table->string('statut', 20);
            $table->unsignedInteger('latence_ms')->nullable();
            $table->decimal('cpu', 5, 2)->nullable();
            $table->decimal('ram', 5, 2)->nullable();
            $table->decimal('disque', 5, 2)->nullable();
            $table->unsignedBigInteger('trafic_entrant')->nullable();
            $table->unsignedBigInteger('trafic_sortant')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::create('maintenances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipement_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('noeud_reseau_id')->nullable()->constrained('noeuds_reseau')->nullOnDelete();
            $table->string('titre', 200);
            $table->string('type', 20)->default('preventive');
            $table->date('date_prevue')->index();
            $table->date('date_realisee')->nullable();
            $table->string('technicien', 120)->nullable();
            $table->string('statut', 20)->default('planifiee');
            $table->decimal('cout', 15, 2)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['maintenances', 'metriques_reseau', 'noeuds_reseau', 'ticket_commentaires', 'tickets', 'equipements', 'litiges',
            'contrats', 'campagnes_mailing', 'rendez_vous', 'courriers', 'appels', 'fichiers', 'dossiers'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
