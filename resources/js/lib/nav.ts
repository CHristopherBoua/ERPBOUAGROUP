import {
  LayoutDashboard, Users, DollarSign, ShoppingCart, Shield, Settings, Building2, TrendingUp, Clock,
  CalendarDays, Banknote, UserPlus, GraduationCap, Star, FileText, Receipt, PiggyBank, BarChart3,
  Landmark, Package, Tag, Truck, Award, Boxes, Phone, HardDrive, Contact, Mail, CalendarClock,
  Inbox, Scale, Gavel, LifeBuoy, Monitor, Wrench, Network, Activity, LineChart, Bell, Zap,
  UserCog, ServerCog, type LucideIcon,
} from "lucide-react";
import type { ModuleKey } from "@/lib/auth";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  children?: NavItem[];
  /** Mots-clés supplémentaires pour la recherche Ctrl+K. */
  keywords?: string;
};

export type NavSection = {
  title: string;
  /** Module requis (absent = visible par tous les utilisateurs connectés). */
  module?: ModuleKey;
  items: NavItem[];
};

export const navigation: NavSection[] = [
  {
    title: "",
    items: [
      { label: "Self-Service", href: "/self-service", icon: Zap, keywords: "pointer congé ticket rapide" },
      { label: "Centre d'alertes", href: "/alertes", icon: Bell, keywords: "alerte problème anticipation" },
    ],
  },
  {
    title: "",
    module: "dashboard",
    items: [{ label: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Ressources Humaines",
    module: "rh",
    items: [
      {
        label: "Employés", href: "/rh/employes", icon: Users,
        children: [
          { label: "Liste des employés", href: "/rh/employes", icon: Users },
          { label: "Organigramme", href: "/rh/organigramme", icon: Building2 },
          { label: "Recrutement", href: "/rh/recrutement", icon: UserPlus },
        ],
      },
      {
        label: "Présences", href: "/rh/presences", icon: Clock,
        children: [
          { label: "Pointages", href: "/rh/presences/pointages", icon: Clock },
          { label: "Planning", href: "/rh/presences/planning", icon: CalendarDays },
        ],
      },
      { label: "Congés & Absences", href: "/rh/conges", icon: CalendarDays },
      {
        label: "Paie", href: "/rh/paie", icon: Banknote,
        children: [
          { label: "Bulletins de paie", href: "/rh/paie/bulletins", icon: FileText },
          { label: "Déclarations", href: "/rh/paie/declarations", icon: Receipt },
        ],
      },
      { label: "Formations", href: "/rh/formations", icon: GraduationCap },
      { label: "Évaluations", href: "/rh/evaluations", icon: Star },
    ],
  },
  {
    title: "Finance & Comptabilité",
    module: "finance",
    items: [
      { label: "Tableau de trésorerie", href: "/finance/tresorerie", icon: TrendingUp },
      { label: "Transactions", href: "/finance/transactions", icon: DollarSign },
      { label: "Budgets", href: "/finance/budgets", icon: PiggyBank },
      {
        label: "Facturation", href: "/finance/facturation", icon: Receipt,
        children: [
          { label: "Factures clients", href: "/finance/facturation/clients", icon: FileText },
          { label: "Reçus de paiement", href: "/finance/facturation/recus", icon: Receipt },
          { label: "Notes de frais", href: "/finance/facturation/frais", icon: Receipt },
        ],
      },
      {
        label: "États financiers", href: "/finance/etats", icon: BarChart3,
        children: [
          { label: "Compte de résultat", href: "/finance/etats/resultat", icon: BarChart3 },
          { label: "Bilan", href: "/finance/etats/bilan", icon: Landmark },
          { label: "Grand Livre", href: "/finance/etats/grand-livre", icon: FileText },
        ],
      },
    ],
  },
  {
    title: "Commercial & CRM",
    module: "commercial",
    items: [
      { label: "Clients & Prospects", href: "/commercial/clients", icon: Users },
      { label: "Pipeline commercial", href: "/commercial/pipeline", icon: TrendingUp },
      { label: "Devis & Commandes", href: "/commercial/devis", icon: ShoppingCart },
      {
        label: "Catalogue produits", href: "/commercial/catalogue", icon: Package,
        children: [
          { label: "Produits", href: "/commercial/catalogue/produits", icon: Tag },
          { label: "Catégories", href: "/commercial/catalogue/categories", icon: Boxes },
          { label: "Livraisons", href: "/commercial/catalogue/livraisons", icon: Truck },
        ],
      },
      { label: "Commissions", href: "/commercial/commissions", icon: Award },
    ],
  },
  {
    title: "Secrétariat & Direction",
    module: "secretariat",
    items: [
      { label: "Contacts clients & prospects", href: "/secretariat/contacts", icon: Contact, keywords: "annuaire base de données enregistrement client" },
      { label: "Courrier & registre", href: "/secretariat/courrier", icon: Inbox, keywords: "traitement fichiers courrier entrant sortant" },
      { label: "Agenda de direction", href: "/secretariat/agenda", icon: CalendarClock, keywords: "rendez-vous réunion" },
      { label: "Mailing", href: "/secretariat/mailing", icon: Mail, keywords: "campagne emailing newsletter" },
    ],
  },
  {
    title: "Appels & Visio",
    module: "communication",
    items: [{ label: "Appels & visioconférences", href: "/communication/appels", icon: Phone, keywords: "call voice téléphone visio" }],
  },
  {
    title: "Stockage",
    module: "stockage",
    items: [{ label: "Gestionnaire de fichiers", href: "/stockage/fichiers", icon: HardDrive, keywords: "documents upload drive stockage" }],
  },
  {
    title: "Juridique",
    module: "juridique",
    items: [
      { label: "Contrats", href: "/juridique/contrats", icon: Scale, keywords: "traitement de contrat juridiction" },
      { label: "Contentieux", href: "/juridique/litiges", icon: Gavel, keywords: "litige audience tribunal" },
    ],
  },
  {
    title: "Support informatique",
    module: "support_it",
    items: [
      { label: "Tickets d'incident", href: "/support/tickets", icon: LifeBuoy, keywords: "problème informatique helpdesk" },
      { label: "Parc informatique", href: "/support/parc", icon: Monitor, keywords: "équipement matériel inventaire" },
      { label: "Maintenance", href: "/support/maintenance", icon: Wrench },
      { label: "Réseau", href: "/support/reseau", icon: Network, keywords: "administration réseau routeur switch" },
      { label: "Audit & surveillance", href: "/support/surveillance", icon: Activity, keywords: "trafic logs journaux audit" },
    ],
  },
  {
    title: "Data Analyse",
    module: "analytics",
    items: [{ label: "Analyses & explorateur", href: "/analytics", icon: LineChart, keywords: "data analyste statistiques" }],
  },
  {
    title: "Administration",
    module: "admin",
    items: [
      { label: "Utilisateurs & rôles", href: "/admin/utilisateurs", icon: UserCog, keywords: "administrateur système comptes droits" },
      { label: "Santé du système", href: "/support/surveillance?onglet=sante", icon: ServerCog, keywords: "sysadmin serveur base de données" },
      { label: "Filiales & Structure", href: "/admin/filiales", icon: Building2 },
      { label: "Sécurité & Accès", href: "/admin/securite", icon: Shield },
      { label: "Paramètres", href: "/admin/parametres", icon: Settings },
    ],
  },
  {
    title: "Mon compte",
    items: [
      { label: "Profil & sécurité", href: "/compte", icon: Settings, keywords: "mot de passe notifications push sessions" },
      { label: "Sous-utilisateurs", href: "/compte/sous-utilisateurs", icon: Users, keywords: "délégation accès" },
    ],
  },
];

/** Sections visibles pour un utilisateur donné. */
export function visibleNavigation(can: (m: ModuleKey) => boolean): NavSection[] {
  return navigation.filter((s) => !s.module || can(s.module));
}

/** Liste à plat de toutes les pages accessibles (palette Ctrl+K). */
export function flatPages(can: (m: ModuleKey) => boolean) {
  const out: { label: string; href: string; section: string; icon: LucideIcon; keywords: string }[] = [];
  for (const s of visibleNavigation(can)) {
    const walk = (items: NavItem[], parent?: string) => {
      for (const i of items) {
        if (i.children) walk(i.children, i.label);
        else out.push({ label: i.label, href: i.href, section: parent ?? s.title, icon: i.icon, keywords: i.keywords ?? "" });
      }
    };
    walk(s.items);
  }
  return out.filter((p, i, a) => a.findIndex((x) => x.href === p.href) === i);
}
