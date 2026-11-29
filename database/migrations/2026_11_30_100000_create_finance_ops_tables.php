<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notes_frais', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employe_id')->nullable()->constrained()->nullOnDelete();
            $table->string('beneficiaire', 150);
            $table->string('poste', 120)->nullable();
            $table->date('date');
            $table->string('categorie', 20)->index(); // transport, hebergement, repas, formation, fournitures, autre
            $table->string('description', 255);
            $table->decimal('montant', 15, 2);
            $table->boolean('justificatif')->default(false);
            $table->foreignId('fichier_id')->nullable()->constrained('fichiers')->nullOnDelete();
            $table->string('statut', 20)->default('en_attente')->index(); // en_attente, approuve, rejete, rembourse
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->foreignId('valide_par')->nullable()->constrained('users')->nullOnDelete();
            $table->text('commentaire')->nullable();
            $table->timestamps();
        });

        Schema::create('paiements', function (Blueprint $table) {
            $table->id();
            $table->string('numero', 40)->unique();
            $table->date('date_emission');
            $table->date('date_reglement')->nullable();
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('facture_id')->nullable()->constrained()->nullOnDelete();
            $table->string('ref_facture', 40)->nullable();
            $table->decimal('montant_ht', 18, 2)->default(0);
            $table->decimal('tva', 18, 2)->default(0);
            $table->decimal('montant_ttc', 18, 2);
            $table->string('mode_reglement', 20); // virement, cheque, especes, mobile_money, compensation
            $table->string('reference', 60)->nullable();
            $table->string('statut', 20)->default('valide')->index(); // valide, en_attente, annule
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('emetteur', 120)->nullable();
            $table->timestamps();
        });

        Schema::create('declarations', function (Blueprint $table) {
            $table->id();
            $table->string('type', 10)->index(); // CNPS, ITS, TS, FDFP
            $table->string('libelle', 150);
            $table->string('periode', 40);
            $table->date('echeance')->index();
            $table->decimal('montant', 18, 2);
            $table->string('statut', 20)->default('a_soumettre')->index(); // a_soumettre, soumise, validee, en_retard
            $table->string('reference', 60)->nullable();
            $table->date('date_soumission')->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('livraisons', function (Blueprint $table) {
            $table->id();
            $table->string('numero', 40)->unique();
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->string('ref_commande', 40)->nullable();
            $table->date('date_commande')->nullable();
            $table->date('date_prevue')->index();
            $table->date('date_livraison')->nullable();
            $table->json('articles')->nullable();
            $table->string('destination', 255)->nullable();
            $table->string('transporteur', 120)->nullable();
            $table->string('statut', 20)->default('en_attente')->index(); // en_attente, en_cours, livree, retard, annulee
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('comptes_bancaires', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 150);
            $table->string('banque', 100)->nullable();
            $table->string('numero', 40)->nullable(); // numéro masqué (ex. ****4521)
            $table->string('devise', 8)->default('FCFA');
            $table->decimal('solde', 18, 2)->default(0);
            $table->decimal('solde_precedent', 18, 2)->nullable(); // dernier relevé, pour la variation
            $table->date('date_releve')->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->boolean('actif')->default(true);
            $table->timestamps();
        });

        Schema::create('parametres', function (Blueprint $table) {
            $table->id();
            $table->string('cle', 80)->unique();
            $table->json('valeur')->nullable();
            $table->foreignId('modifie_par')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['parametres', 'comptes_bancaires', 'livraisons', 'declarations', 'paiements', 'notes_frais'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
