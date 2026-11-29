<?php

namespace Database\Seeders;

use App\Models\Dossier;
use App\Models\Filiale;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([ErpDataSeeder::class, ErpOperationsSeeder::class]);
        $this->seedUsers();
        $this->seedDossiers();

        if (config('erp.seed.demo_modules')) {
            $this->call(DemoModulesSeeder::class);
        }
    }

    private function seedUsers(): void
    {
        $email = config('erp.seed.admin_email');
        $password = config('erp.seed.admin_password');
        $generated = false;
        if (! $password) {
            $password = Str::password(16);
            $generated = true;
        }

        $siege = Filiale::where('nom', 'BOUA Group')->value('id');

        if (! User::where('email', $email)->exists()) {
            User::create([
                'name' => 'Administrateur BOUA', 'email' => $email, 'password' => $password,
                'role' => 'super_admin', 'filiale_id' => $siege, 'poste' => 'Administrateur ERP',
            ]);
            $this->command?->warn("Compte super administrateur : {$email}".($generated ? " — mot de passe généré : {$password} (à changer après la première connexion)" : ''));
        }

        // Comptes rattachés aux fiches employés existantes (mot de passe commun défini par ERP_DEMO_PASSWORD).
        $demo = config('erp.seed.demo_password');
        if (! $demo) {
            return;
        }
        $comptes = [
            'k.atta@bouagroup.com' => 'dg',
            'a.diallo@bouagroup.com' => 'drh',
            's.konan@bouagroup.com' => 'daf',
            'jp.assi@bouatech.com' => 'sysadmin',
            'h.bogui@bouagroup.com' => 'secretariat',
            't.gnagne@bouadist.com' => 'commercial',
            'f.traore@bouagroup.com' => 'employe',
            'a.assouan@bouafintech.com' => 'it_support',
            'i.yao@bouastrategie.com' => 'juriste',
            'm.kone@bouafintech.com' => 'analyste',
        ];
        foreach ($comptes as $mail => $role) {
            $emp = \App\Models\Employe::where('email', $mail)->first();
            if (! $emp || User::where('email', $mail)->exists()) {
                continue;
            }
            $user = User::create([
                'name' => $emp->nom_complet, 'email' => $mail, 'password' => $demo, 'role' => $role,
                'filiale_id' => $emp->filiale_id, 'poste' => $emp->poste, 'telephone' => $emp->telephone,
            ]);
            $emp->update(['user_id' => $user->id]);
        }
        $this->command?->info(count($comptes).' comptes collaborateurs créés (mot de passe : ERP_DEMO_PASSWORD).');
    }

    /** Arborescence de départ du gestionnaire de fichiers. */
    private function seedDossiers(): void
    {
        $tree = [
            'Direction Générale' => ['Conseils d\'administration', 'Rapports annuels', 'Notes de service'],
            'Ressources Humaines' => ['Contrats de travail', 'Dossiers du personnel', 'Paie'],
            'Finance' => ['Factures fournisseurs', 'Relevés bancaires', 'Déclarations fiscales'],
            'Juridique' => ['Contrats clients', 'Contrats fournisseurs', 'Contentieux', 'Statuts & PV'],
            'Commercial' => ['Propositions', 'Présentations', 'Appels d\'offres'],
            'Secrétariat' => ['Courrier entrant', 'Courrier sortant', 'Modèles'],
            'Informatique' => ['Procédures', 'Licences', 'Sauvegardes'],
        ];
        $modules = ['Ressources Humaines' => 'rh', 'Finance' => 'finance', 'Juridique' => 'juridique', 'Commercial' => 'commercial',
            'Secrétariat' => 'secretariat', 'Informatique' => 'support_it'];

        foreach ($tree as $racine => $enfants) {
            $d = Dossier::firstOrCreate(['parent_id' => null, 'nom' => $racine], ['module' => $modules[$racine] ?? null]);
            foreach ($enfants as $e) {
                Dossier::firstOrCreate(['parent_id' => $d->id, 'nom' => $e], ['module' => $d->module]);
            }
        }
    }
}
