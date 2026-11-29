<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('filiales', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 120)->unique();
            $table->string('code', 20)->nullable()->unique();
            $table->string('secteur', 120)->nullable();
            $table->string('pays', 80)->default("Côte d'Ivoire");
            $table->string('ville', 80)->nullable();
            $table->string('directeur', 120)->nullable();
            $table->string('couleur', 9)->default('#DC5E13');
            $table->decimal('objectif_mensuel', 18, 2)->default(0);
            $table->boolean('actif')->default(true);
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 30)->default('employe')->after('password');
            $table->foreignId('filiale_id')->nullable()->after('role')->constrained('filiales')->nullOnDelete();
            // Sous-utilisateur : compte délégué rattaché à un compte parent.
            $table->foreignId('parent_id')->nullable()->after('filiale_id')->constrained('users')->cascadeOnDelete();
            $table->json('modules')->nullable()->after('parent_id');
            $table->boolean('lecture_seule')->default(false)->after('modules');
            $table->boolean('actif')->default(true)->after('lecture_seule');
            $table->date('expire_le')->nullable()->after('actif');
            $table->string('telephone', 40)->nullable()->after('expire_le');
            $table->string('poste', 120)->nullable()->after('telephone');
            $table->timestamp('last_login_at')->nullable();
            $table->string('last_login_ip', 45)->nullable();
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 40)->index();
            $table->string('module', 40)->nullable()->index();
            $table->string('auditable_type')->nullable();
            $table->unsignedBigInteger('auditable_id')->nullable();
            $table->string('description', 255);
            $table->json('changes')->nullable();
            $table->string('ip', 45)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
            $table->index(['auditable_type', 'auditable_id']);
        });

        Schema::create('request_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('method', 10);
            $table->string('path', 255);
            $table->string('route', 255)->nullable()->index();
            $table->unsignedSmallInteger('status')->index();
            $table->unsignedInteger('duration_ms');
            $table->string('ip', 45)->nullable()->index();
            $table->string('user_agent', 255)->nullable();
            $table->unsignedInteger('bytes')->default(0);
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::create('app_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('titre', 200);
            $table->text('message')->nullable();
            $table->string('type', 20)->default('info'); // info, succes, alerte, critique
            $table->string('lien', 255)->nullable();
            $table->timestamp('lu_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'lu_at']);
        });

        Schema::create('alertes', function (Blueprint $table) {
            $table->id();
            $table->string('cle', 120)->unique(); // évite les doublons d'une même alerte
            $table->string('niveau', 20)->default('attention'); // info, attention, critique
            $table->string('module', 40)->index();
            $table->string('titre', 200);
            $table->text('message')->nullable();
            $table->string('lien', 255)->nullable();
            $table->string('statut', 20)->default('ouverte')->index(); // ouverte, acquittee, resolue
            $table->foreignId('acquittee_par')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('acquittee_at')->nullable();
            $table->timestamp('resolue_at')->nullable();
            $table->timestamp('derniere_detection')->nullable();
            $table->timestamps();
        });

        Schema::create('push_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('endpoint', 500)->unique();
            $table->string('public_key', 255);
            $table->string('auth_token', 255);
            $table->string('user_agent', 255)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('push_subscriptions');
        Schema::dropIfExists('alertes');
        Schema::dropIfExists('app_notifications');
        Schema::dropIfExists('request_logs');
        Schema::dropIfExists('audit_logs');
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('filiale_id');
            $table->dropConstrainedForeignId('parent_id');
            $table->dropColumn(['role', 'modules', 'lecture_seule', 'actif', 'expire_le', 'telephone', 'poste', 'last_login_at', 'last_login_ip']);
        });
        Schema::dropIfExists('filiales');
    }
};
