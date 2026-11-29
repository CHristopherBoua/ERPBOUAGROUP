<?php

/*
|--------------------------------------------------------------------------
| BOUA Group ERP — modules, rôles et ressources CRUD
|--------------------------------------------------------------------------
| Chaque ressource listée ici obtient automatiquement les routes
| GET/POST /api/{cle}, GET/PUT/DELETE /api/{cle}/{id} et GET /api/{cle}/export,
| protégées par le module indiqué.
*/

return [

    'modules' => [
        'dashboard' => 'Tableau de bord',
        'rh' => 'Ressources Humaines',
        'finance' => 'Finance & Comptabilité',
        'commercial' => 'Commercial & CRM',
        'communication' => 'Appels & Visio',
        'stockage' => 'Stockage & Fichiers',
        'secretariat' => 'Secrétariat & Assistance Direction',
        'juridique' => 'Juridique & Contrats',
        'support_it' => 'Support informatique',
        'sysadmin' => 'Administration système',
        'analytics' => 'Data Analyse',
        'admin' => 'Administration',
    ],

    'roles' => [
        'super_admin' => ['label' => 'Super administrateur', 'modules' => ['*']],
        'dg' => ['label' => 'Direction Générale', 'modules' => ['*']],
        'drh' => ['label' => 'Direction RH', 'modules' => ['dashboard', 'rh', 'communication', 'stockage', 'secretariat']],
        'daf' => ['label' => 'Direction Financière', 'modules' => ['dashboard', 'finance', 'analytics', 'communication', 'stockage']],
        'commercial' => ['label' => 'Commercial', 'modules' => ['dashboard', 'commercial', 'communication', 'stockage', 'secretariat']],
        'secretariat' => ['label' => 'Secrétariat / Assistance Direction', 'modules' => ['dashboard', 'secretariat', 'commercial', 'communication', 'stockage']],
        'juriste' => ['label' => 'Juriste', 'modules' => ['dashboard', 'juridique', 'communication', 'stockage']],
        'it_support' => ['label' => 'Technicien support IT', 'modules' => ['dashboard', 'support_it', 'communication', 'stockage']],
        'sysadmin' => ['label' => 'Administrateur système', 'modules' => ['dashboard', 'support_it', 'sysadmin', 'admin', 'communication', 'stockage']],
        'analyste' => ['label' => 'Data Analyste', 'modules' => ['dashboard', 'analytics', 'finance', 'commercial', 'rh', 'stockage']],
        'employe' => ['label' => 'Collaborateur', 'modules' => ['communication', 'stockage']],
    ],

    // Quota de stockage par filiale (octets) affiché dans le gestionnaire de fichiers.
    'storage_quota' => (int) env('ERP_STORAGE_QUOTA', 50 * 1024 * 1024 * 1024),

    // Données initiales (php artisan db:seed). Lues via config() car env() est vide une fois la configuration mise en cache.
    'seed' => [
        'admin_email' => env('ERP_ADMIN_EMAIL', 'admin@bouagroup.com'),
        'admin_password' => env('ERP_ADMIN_PASSWORD'),
        'demo_password' => env('ERP_DEMO_PASSWORD'),
        'demo_modules' => (bool) env('ERP_SEED_DEMO', false),
    ],

    // Taille maximale d'un fichier téléversé (Ko).
    'max_upload_kb' => (int) env('ERP_MAX_UPLOAD_KB', 51200),

    'resources' => [

        // ─── Administration ───────────────────────────────────────────
        'filiales' => [
            'model' => App\Models\Filiale::class, 'module' => 'admin', 'read_module' => 'dashboard',
            'search' => ['nom', 'code', 'ville'], 'filters' => ['pays', 'actif'], 'sort' => 'nom',
            'rules' => [
                'nom' => 'required|string|max:120', 'code' => 'nullable|string|max:20', 'secteur' => 'nullable|string|max:120',
                'pays' => 'nullable|string|max:80', 'ville' => 'nullable|string|max:80', 'directeur' => 'nullable|string|max:120',
                'couleur' => 'nullable|string|max:9', 'objectif_mensuel' => 'nullable|numeric', 'actif' => 'boolean',
            ],
        ],

        // ─── RH ───────────────────────────────────────────────────────
        'employes' => [
            'model' => App\Models\Employe::class, 'module' => 'rh',
            'search' => ['prenom', 'nom', 'poste', 'matricule', 'email'], 'filters' => ['filiale_id', 'statut', 'departement', 'type_contrat'], 'sort' => 'nom',
            'rules' => [
                'matricule' => 'required|string|max:30', 'prenom' => 'required|string|max:80', 'nom' => 'required|string|max:80',
                'email' => 'nullable|email|max:150', 'telephone' => 'nullable|string|max:40', 'poste' => 'nullable|string|max:120',
                'departement' => 'nullable|string|max:120', 'filiale_id' => 'nullable|exists:filiales,id',
                'statut' => 'in:actif,conge,absent,formation,suspendu', 'date_embauche' => 'nullable|date', 'salaire' => 'nullable|numeric|min:0',
                'devise' => 'nullable|string|max:8', 'manager_id' => 'nullable|exists:employes,id', 'site' => 'nullable|string|max:120',
                'type_contrat' => 'in:CDI,CDD,Stage,Prestataire', 'solde_conge' => 'nullable|numeric', 'conges_pris' => 'nullable|numeric',
            ],
        ],
        'conges' => [
            'model' => App\Models\Conge::class, 'module' => 'rh',
            'search' => ['motif', 'type'], 'filters' => ['statut', 'type', 'employe_id'], 'sort' => '-date_demande',
            'rules' => [
                'employe_id' => 'required|exists:employes,id', 'type' => 'required|in:Annuel,Maladie,Maternité,Paternité,Sans solde,Formation,RTT',
                'date_debut' => 'required|date', 'date_fin' => 'required|date|after_or_equal:date_debut', 'jours' => 'nullable|numeric|min:0',
                'statut' => 'in:en_attente,approuve,refuse,annule', 'motif' => 'nullable|string|max:500',
            ],
        ],
        'pointages' => [
            'model' => App\Models\Pointage::class, 'module' => 'rh',
            'search' => ['site'], 'filters' => ['statut', 'mode', 'employe_id', 'date'], 'sort' => '-date',
            'rules' => [
                'employe_id' => 'required|exists:employes,id', 'date' => 'required|date', 'entree' => 'nullable|date_format:H:i',
                'sortie' => 'nullable|date_format:H:i', 'heures_travaillees' => 'nullable|numeric', 'heures_sup' => 'nullable|numeric',
                'retard' => 'nullable|integer', 'mode' => 'in:Badgeuse,Mobile GPS,Web,Biométrie', 'statut' => 'in:valide,en_cours,absent,conge,contestation',
                'site' => 'nullable|string|max:120',
            ],
        ],
        'postes' => [
            'model' => App\Models\Poste::class, 'module' => 'rh',
            'search' => ['titre', 'departement', 'lieu'], 'filters' => ['statut', 'type', 'filiale_id'], 'sort' => '-date_ouverture',
            'rules' => [
                'titre' => 'required|string|max:150', 'filiale_id' => 'nullable|exists:filiales,id', 'departement' => 'nullable|string|max:120',
                'type' => 'in:CDI,CDD,Stage,Consultant', 'lieu' => 'nullable|string|max:120', 'date_ouverture' => 'nullable|date',
                'date_cloture' => 'nullable|date', 'statut' => 'in:ouvert,en_cours,pourvu,suspendu', 'responsable' => 'nullable|string|max:120',
                'salaire' => 'nullable|string|max:60',
            ],
        ],
        'candidats' => [
            'model' => App\Models\Candidat::class, 'module' => 'rh',
            'search' => ['nom', 'prenom', 'email'], 'filters' => ['statut', 'poste_id', 'source'], 'sort' => '-date_postulation',
            'rules' => [
                'poste_id' => 'required|exists:postes,id', 'nom' => 'required|string|max:80', 'prenom' => 'required|string|max:80',
                'email' => 'nullable|email', 'telephone' => 'nullable|string|max:40', 'date_postulation' => 'nullable|date',
                'statut' => 'in:nouveau,cv_selectionne,entretien_rh,entretien_tech,offre,retenu,refuse', 'source' => 'nullable|string|max:80',
                'note' => 'nullable|integer|min:0|max:5',
            ],
        ],
        'formations' => [
            'model' => App\Models\Formation::class, 'module' => 'rh',
            'search' => ['titre', 'formateur', 'lieu'], 'filters' => ['statut', 'categorie', 'filiale_id'], 'sort' => '-date_debut',
            'rules' => [
                'titre' => 'required|string|max:150', 'categorie' => 'nullable|string|max:80', 'formateur' => 'nullable|string|max:120',
                'lieu' => 'nullable|string|max:120', 'date_debut' => 'nullable|date', 'date_fin' => 'nullable|date', 'duree_jours' => 'nullable|integer',
                'nb_participants' => 'nullable|integer', 'max_participants' => 'nullable|integer', 'cout' => 'nullable|numeric',
                'filiale_id' => 'nullable|exists:filiales,id', 'statut' => 'in:planifiee,en_cours,terminee,annulee', 'certifiante' => 'boolean',
            ],
        ],
        'evaluations' => [
            'model' => App\Models\Evaluation::class, 'module' => 'rh',
            'search' => ['employe', 'matricule', 'evaluateur'], 'filters' => ['statut', 'periode', 'filiale_id'], 'sort' => '-date_eval',
            'rules' => [
                'employe' => 'required|string|max:150', 'matricule' => 'nullable|string|max:30', 'filiale_id' => 'nullable|exists:filiales,id',
                'poste' => 'nullable|string|max:120', 'evaluateur' => 'nullable|string|max:120', 'periode' => 'nullable|string|max:40',
                'date_eval' => 'nullable|date', 'statut' => 'in:planifie,en_cours,finalise,valide', 'note_globale' => 'nullable|numeric',
                'note_objectifs' => 'nullable|numeric', 'note_competences' => 'nullable|numeric', 'note_comportement' => 'nullable|numeric',
                'commentaire' => 'nullable|string', 'promotion' => 'boolean',
            ],
        ],
        'bulletins' => [
            'model' => App\Models\Bulletin::class, 'module' => 'rh',
            'search' => ['nom', 'prenom', 'matricule'], 'filters' => ['statut', 'periode', 'filiale_id'], 'sort' => 'nom',
            'rules' => [
                'matricule' => 'required|string|max:30', 'nom' => 'required|string|max:80', 'prenom' => 'nullable|string|max:80',
                'filiale_id' => 'nullable|exists:filiales,id', 'poste' => 'nullable|string|max:120', 'periode' => 'required|string|max:40',
                'salaire_brut' => 'required|numeric', 'cotisations' => 'nullable|numeric', 'salaire_net' => 'nullable|numeric',
                'statut' => 'in:brouillon,valide,envoye,archive',
            ],
        ],

        // ─── Finance ──────────────────────────────────────────────────
        'transactions' => [
            'model' => App\Models\Transaction::class, 'module' => 'finance',
            'search' => ['libelle', 'tiers', 'reference', 'compte'], 'filters' => ['journal', 'statut', 'filiale_id'], 'sort' => '-date',
            'rules' => [
                'date' => 'required|date', 'libelle' => 'required|string|max:200', 'tiers' => 'nullable|string|max:150',
                'compte' => 'nullable|string|max:20', 'journal' => 'in:Achats,Ventes,Banque,Caisse,OD,Paie', 'debit' => 'nullable|numeric|min:0',
                'credit' => 'nullable|numeric|min:0', 'devise' => 'nullable|string|max:8', 'filiale_id' => 'nullable|exists:filiales,id',
                'statut' => 'in:valide,en_attente,rapproche,annule', 'reference' => 'nullable|string|max:60',
            ],
        ],
        'budgets' => [
            'model' => App\Models\Budget::class, 'module' => 'finance',
            'search' => ['categorie', 'poste', 'departement'], 'filters' => ['categorie', 'filiale_id', 'exercice'], 'sort' => 'categorie',
            'rules' => [
                'exercice' => 'nullable|integer', 'categorie' => 'required|string|max:120', 'poste' => 'required|string|max:150',
                'filiale_id' => 'nullable|exists:filiales,id', 'departement' => 'nullable|string|max:80', 'budget_initial' => 'required|numeric',
                'budget_revise' => 'nullable|numeric', 'engage' => 'nullable|numeric', 'realise' => 'nullable|numeric', 'devise' => 'nullable|string|max:8',
            ],
        ],
        'factures' => [
            'model' => App\Models\Facture::class, 'module' => 'finance',
            'search' => ['numero', 'description'], 'filters' => ['statut', 'filiale_id', 'client_id'], 'sort' => '-date',
            'rules' => [
                'numero' => 'required|string|max:40', 'date' => 'required|date', 'echeance' => 'nullable|date', 'client_id' => 'required|exists:clients,id',
                'description' => 'nullable|string|max:255', 'montant_ht' => 'required|numeric', 'tva' => 'nullable|numeric', 'montant_ttc' => 'nullable|numeric',
                'devise' => 'nullable|string|max:8', 'filiale_id' => 'nullable|exists:filiales,id',
                'statut' => 'in:brouillon,envoyee,partiellement_payee,payee,en_retard,annulee', 'solde_restant' => 'nullable|numeric',
            ],
        ],
        'indicateurs' => [
            'model' => App\Models\IndicateurMensuel::class, 'module' => 'finance', 'read_module' => 'dashboard',
            'search' => ['mois'], 'filters' => [], 'sort' => 'periode',
            'rules' => [
                'periode' => 'required|date', 'mois' => 'required|string|max:20', 'label' => 'required|string|max:10', 'ca' => 'required|numeric',
                'depenses' => 'required|numeric', 'objectif' => 'required|numeric', 'atteints' => 'integer', 'partiels' => 'integer',
                'non_atteints' => 'integer', 'taux_moyen' => 'numeric',
            ],
        ],

        // ─── Finance : opérations ─────────────────────────────────────
        'notes-frais' => [
            'model' => App\Models\NoteFrais::class, 'module' => 'finance',
            'search' => ['beneficiaire', 'description'], 'filters' => ['statut', 'categorie', 'filiale_id'], 'sort' => '-date',
            'rules' => [
                'employe_id' => 'nullable|exists:employes,id', 'beneficiaire' => 'required|string|max:150', 'poste' => 'nullable|string|max:120',
                'date' => 'required|date', 'categorie' => 'required|in:transport,hebergement,repas,formation,fournitures,autre',
                'description' => 'required|string|max:255', 'montant' => 'required|numeric|min:0', 'justificatif' => 'boolean',
                'fichier_id' => 'nullable|exists:fichiers,id', 'statut' => 'in:en_attente,approuve,rejete,rembourse',
                'filiale_id' => 'nullable|exists:filiales,id', 'commentaire' => 'nullable|string',
            ],
        ],
        'paiements' => [
            'model' => App\Models\Paiement::class, 'module' => 'finance',
            'search' => ['numero', 'ref_facture', 'reference', 'emetteur'], 'filters' => ['statut', 'mode_reglement', 'filiale_id', 'client_id'], 'sort' => '-date_emission',
            'rules' => [
                'numero' => 'nullable|string|max:40', 'date_emission' => 'nullable|date', 'date_reglement' => 'nullable|date',
                'client_id' => 'nullable|exists:clients,id', 'facture_id' => 'nullable|exists:factures,id', 'ref_facture' => 'nullable|string|max:40',
                'montant_ht' => 'nullable|numeric', 'tva' => 'nullable|numeric', 'montant_ttc' => 'required|numeric|min:0',
                'mode_reglement' => 'required|in:virement,cheque,especes,mobile_money,compensation', 'reference' => 'nullable|string|max:60',
                'statut' => 'in:valide,en_attente,annule', 'filiale_id' => 'nullable|exists:filiales,id', 'emetteur' => 'nullable|string|max:120',
            ],
        ],
        'comptes-bancaires' => [
            'model' => App\Models\CompteBancaire::class, 'module' => 'finance',
            'search' => ['nom', 'banque', 'numero'], 'filters' => ['filiale_id', 'actif'], 'sort' => 'nom',
            'rules' => [
                'nom' => 'required|string|max:150', 'banque' => 'nullable|string|max:100', 'numero' => 'nullable|string|max:40',
                'devise' => 'nullable|string|max:8', 'solde' => 'required|numeric', 'date_releve' => 'nullable|date',
                'filiale_id' => 'nullable|exists:filiales,id', 'actif' => 'boolean',
            ],
        ],
        'declarations' => [
            'model' => App\Models\Declaration::class, 'module' => 'rh', 'also' => ['finance'],
            'search' => ['libelle', 'periode', 'reference'], 'filters' => ['type', 'statut', 'filiale_id'], 'sort' => '-echeance',
            'rules' => [
                'type' => 'required|in:CNPS,ITS,TS,FDFP', 'libelle' => 'required|string|max:150', 'periode' => 'required|string|max:40',
                'echeance' => 'required|date', 'montant' => 'required|numeric|min:0', 'statut' => 'in:a_soumettre,soumise,validee,en_retard',
                'reference' => 'nullable|string|max:60', 'date_soumission' => 'nullable|date', 'filiale_id' => 'nullable|exists:filiales,id',
            ],
        ],
        'livraisons' => [
            'model' => App\Models\Livraison::class, 'module' => 'commercial',
            'search' => ['numero', 'ref_commande', 'destination', 'transporteur'], 'filters' => ['statut', 'filiale_id', 'client_id'], 'sort' => '-date_prevue',
            'rules' => [
                'numero' => 'nullable|string|max:40', 'client_id' => 'nullable|exists:clients,id', 'ref_commande' => 'nullable|string|max:40',
                'date_commande' => 'nullable|date', 'date_prevue' => 'required|date', 'date_livraison' => 'nullable|date',
                'articles' => 'nullable|array', 'destination' => 'nullable|string|max:255', 'transporteur' => 'nullable|string|max:120',
                'statut' => 'in:en_attente,en_cours,livree,retard,annulee', 'filiale_id' => 'nullable|exists:filiales,id',
            ],
        ],

        // ─── Commercial / CRM / Contacts ──────────────────────────────
        'clients' => [
            'model' => App\Models\Client::class, 'module' => 'commercial', 'also' => ['secretariat'],
            'search' => ['nom', 'contact', 'email', 'telephone', 'secteur', 'ville'], 'filters' => ['type', 'statut_crm', 'filiale_id', 'secteur', 'ville'], 'sort' => 'nom',
            'rules' => [
                'nom' => 'required|string|max:150', 'type' => 'in:client,prospect,partenaire,fournisseur', 'secteur' => 'nullable|string|max:120',
                'filiale_id' => 'nullable|exists:filiales,id', 'ca_annuel' => 'nullable|numeric', 'statut_crm' => 'in:actif,inactif,perdu,chaud',
                'contact' => 'nullable|string|max:150', 'fonction' => 'nullable|string|max:120', 'email' => 'nullable|email|max:150',
                'telephone' => 'nullable|string|max:40', 'adresse' => 'nullable|string|max:255', 'ville' => 'nullable|string|max:80',
                'pays' => 'nullable|string|max:80', 'commercial' => 'nullable|string|max:120', 'source' => 'nullable|string|max:80',
                'tags' => 'nullable|array', 'notes' => 'nullable|string', 'accepte_mailing' => 'boolean',
            ],
        ],
        'opportunites' => [
            'model' => App\Models\Opportunite::class, 'module' => 'commercial',
            'search' => ['titre', 'description', 'commercial'], 'filters' => ['etape', 'filiale_id', 'client_id'], 'sort' => '-date_creation',
            'rules' => [
                'titre' => 'required|string|max:200', 'client_id' => 'required|exists:clients,id', 'valeur' => 'nullable|numeric',
                'probabilite' => 'nullable|integer|min:0|max:100', 'etape' => 'in:prospection,qualification,proposition,negociation,closing,gagne,perdu',
                'filiale_id' => 'nullable|exists:filiales,id', 'commercial' => 'nullable|string|max:120', 'date_creation' => 'nullable|date',
                'date_cloture_prevue' => 'nullable|date', 'description' => 'nullable|string',
            ],
        ],
        'devis' => [
            'model' => App\Models\Devis::class, 'module' => 'commercial',
            'search' => ['numero', 'objet', 'commercial'], 'filters' => ['statut', 'filiale_id', 'client_id'], 'sort' => '-date',
            'rules' => [
                'numero' => 'required|string|max:40', 'client_id' => 'required|exists:clients,id', 'date' => 'required|date',
                'date_validite' => 'nullable|date', 'montant_ht' => 'required|numeric', 'tva' => 'nullable|numeric', 'montant_ttc' => 'nullable|numeric',
                'statut' => 'in:brouillon,envoye,accepte,refuse,expire', 'commercial' => 'nullable|string|max:120',
                'filiale_id' => 'nullable|exists:filiales,id', 'objet' => 'nullable|string|max:255', 'lignes' => 'nullable|array',
            ],
        ],
        'produits' => [
            'model' => App\Models\Produit::class, 'module' => 'commercial',
            'search' => ['nom', 'reference', 'categorie'], 'filters' => ['categorie', 'filiale_id', 'actif'], 'sort' => 'nom',
            'rules' => [
                'reference' => 'required|string|max:40', 'nom' => 'required|string|max:150', 'categorie' => 'nullable|string|max:120',
                'prix_unitaire' => 'required|numeric|min:0', 'unite' => 'nullable|string|max:40', 'stock' => 'nullable|integer',
                'seuil_alerte' => 'nullable|integer', 'filiale_id' => 'nullable|exists:filiales,id', 'actif' => 'boolean', 'description' => 'nullable|string',
            ],
        ],
        'commissions' => [
            'model' => App\Models\Commission::class, 'module' => 'commercial',
            'search' => ['commercial', 'periode'], 'filters' => ['statut', 'periode'], 'sort' => '-id',
            'rules' => [
                'commercial' => 'required|string|max:120', 'filiale' => 'nullable|string|max:120', 'periode' => 'required|string|max:40',
                'ca_realise' => 'nullable|numeric', 'ca_objectif' => 'nullable|numeric', 'taux' => 'nullable|numeric', 'montant' => 'nullable|numeric',
                'statut' => 'in:en_cours,validee,payee',
            ],
        ],

        // ─── Appels & Visio ───────────────────────────────────────────
        'appels' => [
            'model' => App\Models\Appel::class, 'module' => 'communication',
            'search' => ['contact_nom', 'numero', 'objet', 'notes'], 'filters' => ['direction', 'canal', 'statut', 'user_id', 'client_id'], 'sort' => '-debut',
            'rules' => [
                'direction' => 'required|in:entrant,sortant', 'canal' => 'required|in:telephone,voip,visio',
                'statut' => 'in:planifie,en_cours,termine,manque,messagerie,annule', 'contact_nom' => 'required|string|max:150',
                'numero' => 'nullable|string|max:40', 'client_id' => 'nullable|exists:clients,id', 'objet' => 'nullable|string|max:200',
                'debut' => 'required|date', 'duree_secondes' => 'nullable|integer|min:0', 'notes' => 'nullable|string',
                'lien_visio' => 'nullable|url|max:255', 'participants' => 'nullable|array', 'rappel_le' => 'nullable|date',
            ],
        ],

        // ─── Secrétariat & Assistance Direction ───────────────────────
        'courriers' => [
            'model' => App\Models\Courrier::class, 'module' => 'secretariat',
            'search' => ['reference', 'objet', 'expediteur', 'destinataire'], 'filters' => ['sens', 'statut', 'priorite', 'filiale_id'], 'sort' => '-date_reception',
            'rules' => [
                'reference' => 'nullable|string|max:40', 'sens' => 'required|in:entrant,sortant,interne', 'type' => 'nullable|string|max:60',
                'objet' => 'required|string|max:255', 'expediteur' => 'nullable|string|max:150', 'destinataire' => 'nullable|string|max:150',
                'date_reception' => 'required|date', 'priorite' => 'in:basse,normale,haute,urgente', 'statut' => 'in:recu,en_traitement,traite,archive',
                'affecte_a' => 'nullable|string|max:150', 'echeance' => 'nullable|date', 'fichier_id' => 'nullable|exists:fichiers,id',
                'filiale_id' => 'nullable|exists:filiales,id', 'notes' => 'nullable|string',
            ],
        ],
        'rendez-vous' => [
            'model' => App\Models\RendezVous::class, 'module' => 'secretariat',
            'search' => ['titre', 'lieu', 'notes'], 'filters' => ['statut', 'type'], 'sort' => 'debut',
            'rules' => [
                'titre' => 'required|string|max:200', 'type' => 'in:reunion,rendez_vous,deplacement,visio,autre', 'debut' => 'required|date',
                'fin' => 'nullable|date|after_or_equal:debut', 'lieu' => 'nullable|string|max:150', 'participants' => 'nullable|array',
                'client_id' => 'nullable|exists:clients,id', 'statut' => 'in:planifie,confirme,annule,termine', 'notes' => 'nullable|string',
            ],
        ],
        'campagnes' => [
            'model' => App\Models\CampagneMailing::class, 'module' => 'secretariat', 'also' => ['commercial'],
            'search' => ['nom', 'sujet'], 'filters' => ['statut'], 'sort' => '-id',
            'rules' => [
                'nom' => 'required|string|max:150', 'sujet' => 'required|string|max:200', 'contenu' => 'required|string',
                'segment' => 'nullable|array', 'statut' => 'in:brouillon,programmee,envoi_en_cours,envoyee', 'programmee_le' => 'nullable|date',
            ],
        ],

        // ─── Juridique ────────────────────────────────────────────────
        'contrats' => [
            'model' => App\Models\Contrat::class, 'module' => 'juridique',
            'search' => ['reference', 'titre', 'partie', 'responsable'], 'filters' => ['type', 'statut', 'filiale_id', 'client_id'], 'sort' => 'date_fin',
            'rules' => [
                'reference' => 'required|string|max:40', 'titre' => 'required|string|max:200',
                'type' => 'required|in:commercial,prestation,travail,bail,partenariat,confidentialite,licence,fourniture,autre',
                'partie' => 'required|string|max:150', 'client_id' => 'nullable|exists:clients,id', 'filiale_id' => 'nullable|exists:filiales,id',
                'montant' => 'nullable|numeric', 'devise' => 'nullable|string|max:8', 'date_signature' => 'nullable|date', 'date_debut' => 'nullable|date',
                'date_fin' => 'nullable|date', 'renouvellement_auto' => 'boolean', 'preavis_jours' => 'nullable|integer|min:0',
                'statut' => 'in:brouillon,revue,negociation,signature,actif,expire,resilie', 'responsable' => 'nullable|string|max:120',
                'fichier_id' => 'nullable|exists:fichiers,id', 'clauses' => 'nullable|array', 'notes' => 'nullable|string',
            ],
        ],
        'litiges' => [
            'model' => App\Models\Litige::class, 'module' => 'juridique',
            'search' => ['reference', 'titre', 'partie_adverse', 'avocat', 'juridiction'], 'filters' => ['statut', 'type', 'filiale_id'], 'sort' => 'prochaine_audience',
            'rules' => [
                'reference' => 'required|string|max:40', 'titre' => 'required|string|max:200', 'type' => 'in:commercial,social,fiscal,penal,administratif,autre',
                'partie_adverse' => 'nullable|string|max:150', 'avocat' => 'nullable|string|max:150', 'juridiction' => 'nullable|string|max:150',
                'montant_en_jeu' => 'nullable|numeric', 'statut' => 'in:ouvert,en_cours,audience,jugement,clos', 'prochaine_audience' => 'nullable|date',
                'filiale_id' => 'nullable|exists:filiales,id', 'notes' => 'nullable|string',
            ],
        ],

        // ─── Support informatique ─────────────────────────────────────
        'tickets' => [
            'model' => App\Models\Ticket::class, 'module' => 'support_it',
            'search' => ['reference', 'titre', 'description'], 'filters' => ['statut', 'priorite', 'categorie', 'assigne_id', 'filiale_id'], 'sort' => '-created_at',
            'rules' => [
                'titre' => 'required|string|max:200', 'description' => 'nullable|string',
                'categorie' => 'in:materiel,logiciel,reseau,messagerie,acces,impression,telephonie,securite,autre',
                'priorite' => 'in:basse,normale,haute,critique', 'statut' => 'in:ouvert,en_cours,en_attente,resolu,ferme',
                'assigne_id' => 'nullable|exists:users,id', 'equipement_id' => 'nullable|exists:equipements,id', 'filiale_id' => 'nullable|exists:filiales,id',
                'resolution' => 'nullable|string',
            ],
        ],
        'equipements' => [
            'model' => App\Models\Equipement::class, 'module' => 'support_it',
            'search' => ['nom', 'numero_serie', 'marque', 'modele', 'utilisateur', 'ip'], 'filters' => ['type', 'statut', 'filiale_id'], 'sort' => 'nom',
            'rules' => [
                'nom' => 'required|string|max:150', 'type' => 'in:ordinateur,portable,serveur,imprimante,telephone,ecran,reseau,peripherique,autre',
                'numero_serie' => 'nullable|string|max:80', 'marque' => 'nullable|string|max:80', 'modele' => 'nullable|string|max:80',
                'utilisateur' => 'nullable|string|max:150', 'filiale_id' => 'nullable|exists:filiales,id', 'localisation' => 'nullable|string|max:150',
                'ip' => 'nullable|ip', 'mac' => 'nullable|string|max:20', 'systeme' => 'nullable|string|max:80',
                'statut' => 'in:en_service,en_panne,en_maintenance,stock,reforme', 'date_achat' => 'nullable|date', 'garantie_fin' => 'nullable|date',
                'valeur' => 'nullable|numeric', 'notes' => 'nullable|string',
            ],
        ],
        'maintenances' => [
            'model' => App\Models\Maintenance::class, 'module' => 'support_it',
            'search' => ['titre', 'technicien', 'notes'], 'filters' => ['type', 'statut', 'equipement_id'], 'sort' => 'date_prevue',
            'rules' => [
                'equipement_id' => 'nullable|exists:equipements,id', 'noeud_reseau_id' => 'nullable|exists:noeuds_reseau,id',
                'titre' => 'required|string|max:200', 'type' => 'in:preventive,corrective,mise_a_jour,sauvegarde',
                'date_prevue' => 'required|date', 'date_realisee' => 'nullable|date', 'technicien' => 'nullable|string|max:120',
                'statut' => 'in:planifiee,en_cours,terminee,reportee', 'cout' => 'nullable|numeric', 'notes' => 'nullable|string',
            ],
        ],
        'noeuds-reseau' => [
            'model' => App\Models\NoeudReseau::class, 'module' => 'support_it', 'also' => ['sysadmin'],
            'search' => ['nom', 'ip', 'emplacement'], 'filters' => ['type', 'statut', 'filiale_id'], 'sort' => 'nom',
            'rules' => [
                'nom' => 'required|string|max:120', 'type' => 'in:routeur,switch,firewall,serveur,point_acces,nas,vpn,autre',
                'ip' => 'required|string|max:255', 'port' => 'nullable|integer|min:1|max:65535', 'emplacement' => 'nullable|string|max:150',
                'filiale_id' => 'nullable|exists:filiales,id', 'surveille' => 'boolean', 'notes' => 'nullable|string',
            ],
        ],
    ],
];
