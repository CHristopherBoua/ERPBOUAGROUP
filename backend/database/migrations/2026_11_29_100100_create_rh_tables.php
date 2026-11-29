<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->string('matricule', 30)->unique();
            $table->string('prenom', 80);
            $table->string('nom', 80);
            $table->string('email', 150)->nullable();
            $table->string('telephone', 40)->nullable();
            $table->string('poste', 120)->nullable();
            $table->string('departement', 120)->nullable()->index();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('statut', 20)->default('actif')->index();
            $table->date('date_embauche')->nullable();
            $table->decimal('salaire', 15, 2)->default(0);
            $table->string('devise', 8)->default('FCFA');
            $table->foreignId('manager_id')->nullable()->constrained('employes')->nullOnDelete();
            $table->string('site', 120)->nullable();
            $table->string('type_contrat', 20)->default('CDI');
            $table->decimal('solde_conge', 5, 1)->default(25);
            $table->decimal('conges_pris', 5, 1)->default(0);
            $table->timestamps();
        });

        Schema::create('conges', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employe_id')->constrained()->cascadeOnDelete();
            $table->string('type', 20);
            $table->date('date_debut');
            $table->date('date_fin');
            $table->decimal('jours', 5, 1)->default(0);
            $table->string('statut', 20)->default('en_attente')->index();
            $table->string('motif', 500)->nullable();
            $table->foreignId('valide_par')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('valide_at')->nullable();
            $table->date('date_demande')->nullable();
            $table->timestamps();
        });

        Schema::create('pointages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employe_id')->constrained()->cascadeOnDelete();
            $table->date('date')->index();
            $table->string('entree', 5)->nullable();
            $table->string('sortie', 5)->nullable();
            $table->decimal('heures_travaillees', 5, 2)->default(0);
            $table->decimal('heures_sup', 5, 2)->default(0);
            $table->unsignedInteger('retard')->default(0);
            $table->string('mode', 20)->default('Web');
            $table->string('statut', 20)->default('en_cours');
            $table->string('site', 120)->nullable();
            $table->timestamps();
            $table->unique(['employe_id', 'date']);
        });

        Schema::create('postes', function (Blueprint $table) {
            $table->id();
            $table->string('titre', 150);
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('departement', 120)->nullable();
            $table->string('type', 20)->default('CDI');
            $table->string('lieu', 120)->nullable();
            $table->date('date_ouverture')->nullable();
            $table->date('date_cloture')->nullable();
            $table->string('statut', 20)->default('ouvert');
            $table->string('responsable', 120)->nullable();
            $table->string('salaire', 60)->nullable();
            $table->timestamps();
        });

        Schema::create('candidats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('poste_id')->constrained()->cascadeOnDelete();
            $table->string('nom', 80);
            $table->string('prenom', 80);
            $table->string('email', 150)->nullable();
            $table->string('telephone', 40)->nullable();
            $table->date('date_postulation')->nullable();
            $table->string('statut', 20)->default('nouveau');
            $table->string('source', 80)->nullable();
            $table->unsignedTinyInteger('note')->nullable();
            $table->timestamps();
        });

        Schema::create('formations', function (Blueprint $table) {
            $table->id();
            $table->string('titre', 150);
            $table->string('categorie', 80)->nullable();
            $table->string('formateur', 120)->nullable();
            $table->string('lieu', 120)->nullable();
            $table->date('date_debut')->nullable();
            $table->date('date_fin')->nullable();
            $table->unsignedInteger('duree_jours')->default(1);
            $table->unsignedInteger('nb_participants')->default(0);
            $table->unsignedInteger('max_participants')->default(0);
            $table->decimal('cout', 15, 2)->default(0);
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('statut', 20)->default('planifiee');
            $table->boolean('certifiante')->default(false);
            $table->timestamps();
        });

        Schema::create('evaluations', function (Blueprint $table) {
            $table->id();
            $table->string('employe', 150);
            $table->string('matricule', 30)->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('poste', 120)->nullable();
            $table->string('evaluateur', 120)->nullable();
            $table->string('periode', 40)->nullable();
            $table->date('date_eval')->nullable();
            $table->string('statut', 20)->default('planifie');
            $table->decimal('note_globale', 3, 1)->nullable();
            $table->decimal('note_objectifs', 3, 1)->nullable();
            $table->decimal('note_competences', 3, 1)->nullable();
            $table->decimal('note_comportement', 3, 1)->nullable();
            $table->text('commentaire')->nullable();
            $table->boolean('promotion')->default(false);
            $table->timestamps();
        });

        Schema::create('bulletins', function (Blueprint $table) {
            $table->id();
            $table->string('matricule', 30)->index();
            $table->string('nom', 80);
            $table->string('prenom', 80)->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('poste', 120)->nullable();
            $table->string('periode', 40)->index();
            $table->decimal('salaire_brut', 15, 2);
            $table->decimal('cotisations', 15, 2)->default(0);
            $table->decimal('salaire_net', 15, 2)->default(0);
            $table->string('statut', 20)->default('brouillon');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['bulletins', 'evaluations', 'formations', 'candidats', 'postes', 'pointages', 'conges', 'employes'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
