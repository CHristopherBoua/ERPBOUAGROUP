<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Contacts : clients, prospects, partenaires, fournisseurs (CRM + secrétariat).
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 150)->index();
            $table->string('type', 20)->default('prospect')->index();
            $table->string('secteur', 120)->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->decimal('ca_annuel', 18, 2)->default(0);
            $table->string('statut_crm', 20)->default('actif');
            $table->string('contact', 150)->nullable();
            $table->string('fonction', 120)->nullable();
            $table->string('email', 150)->nullable()->index();
            $table->string('telephone', 40)->nullable();
            $table->string('adresse', 255)->nullable();
            $table->string('ville', 80)->nullable();
            $table->string('pays', 80)->nullable();
            $table->string('commercial', 120)->nullable();
            $table->string('source', 80)->nullable();
            $table->json('tags')->nullable();
            $table->text('notes')->nullable();
            $table->boolean('accepte_mailing')->default(true);
            $table->date('date_creation')->nullable();
            $table->timestamps();
        });

        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->date('date')->index();
            $table->string('libelle', 200);
            $table->string('tiers', 150)->nullable();
            $table->string('compte', 20)->nullable()->index();
            $table->string('journal', 20)->index();
            $table->decimal('debit', 18, 2)->default(0);
            $table->decimal('credit', 18, 2)->default(0);
            $table->string('devise', 8)->default('FCFA');
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('statut', 20)->default('en_attente');
            $table->string('reference', 60)->nullable();
            $table->timestamps();
        });

        Schema::create('budgets', function (Blueprint $table) {
            $table->id();
            $table->unsignedSmallInteger('exercice')->default(2026);
            $table->string('categorie', 120);
            $table->string('poste', 150);
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('departement', 80)->nullable();
            $table->decimal('budget_initial', 18, 2);
            $table->decimal('budget_revise', 18, 2)->default(0);
            $table->decimal('engage', 18, 2)->default(0);
            $table->decimal('realise', 18, 2)->default(0);
            $table->string('devise', 8)->default('FCFA');
            $table->timestamps();
        });

        Schema::create('factures', function (Blueprint $table) {
            $table->id();
            $table->string('numero', 40)->unique();
            $table->date('date');
            $table->date('echeance')->nullable();
            $table->foreignId('client_id')->constrained()->restrictOnDelete();
            $table->string('description', 255)->nullable();
            $table->decimal('montant_ht', 18, 2);
            $table->decimal('tva', 18, 2)->default(0);
            $table->decimal('montant_ttc', 18, 2);
            $table->string('devise', 8)->default('FCFA');
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('statut', 30)->default('brouillon')->index();
            $table->decimal('solde_restant', 18, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('indicateurs_mensuels', function (Blueprint $table) {
            $table->id();
            $table->date('periode')->unique();
            $table->string('mois', 20);
            $table->string('label', 10);
            $table->decimal('ca', 18, 2);
            $table->decimal('depenses', 18, 2);
            $table->decimal('objectif', 18, 2);
            $table->unsignedInteger('atteints')->default(0);
            $table->unsignedInteger('partiels')->default(0);
            $table->unsignedInteger('non_atteints')->default(0);
            $table->decimal('taux_moyen', 5, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('opportunites', function (Blueprint $table) {
            $table->id();
            $table->string('titre', 200);
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->decimal('valeur', 18, 2)->default(0);
            $table->unsignedTinyInteger('probabilite')->default(10);
            $table->string('etape', 20)->default('prospection')->index();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('commercial', 120)->nullable();
            $table->date('date_creation')->nullable();
            $table->date('date_cloture_prevue')->nullable();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('devis', function (Blueprint $table) {
            $table->id();
            $table->string('numero', 40)->unique();
            $table->foreignId('client_id')->constrained()->restrictOnDelete();
            $table->date('date');
            $table->date('date_validite')->nullable();
            $table->decimal('montant_ht', 18, 2);
            $table->decimal('tva', 18, 2)->default(0);
            $table->decimal('montant_ttc', 18, 2);
            $table->string('statut', 20)->default('brouillon');
            $table->string('commercial', 120)->nullable();
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->string('objet', 255)->nullable();
            $table->json('lignes')->nullable();
            $table->timestamps();
        });

        Schema::create('produits', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 40)->unique();
            $table->string('nom', 150);
            $table->string('categorie', 120)->nullable()->index();
            $table->decimal('prix_unitaire', 18, 2);
            $table->string('unite', 40)->default('unité');
            $table->integer('stock')->default(0);
            $table->integer('seuil_alerte')->default(5);
            $table->foreignId('filiale_id')->nullable()->constrained('filiales')->nullOnDelete();
            $table->boolean('actif')->default(true);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('commissions', function (Blueprint $table) {
            $table->id();
            $table->string('commercial', 120);
            $table->string('filiale', 120)->nullable();
            $table->string('periode', 40);
            $table->decimal('ca_realise', 18, 2)->default(0);
            $table->decimal('ca_objectif', 18, 2)->default(0);
            $table->decimal('taux', 5, 2)->default(0);
            $table->decimal('montant', 18, 2)->default(0);
            $table->string('statut', 20)->default('en_cours');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['commissions', 'produits', 'devis', 'opportunites', 'indicateurs_mensuels', 'factures', 'budgets', 'transactions', 'clients'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
