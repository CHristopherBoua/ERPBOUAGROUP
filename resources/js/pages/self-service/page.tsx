"use client";

import { useState } from "react";
import Link from "next/link";
import { Zap, Clock, CalendarPlus, LifeBuoy, Upload, Phone, Search, CalendarClock, CheckCircle2, Loader2 } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal, inputClass, btnPrimary, btnSecondary } from "@/components/ui/Modal";
import { Pill, fmtDate, fmtDateTime } from "@/components/ui/ResourcePage";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";

type Summary = {
  employe: { prenom: string; poste: string } | null;
  pointageDuJour: { entree: string | null; sortie: string | null } | null;
  mesConges: { id: number; type: string; dateDebut: string; dateFin: string; jours: number; statut: string }[];
  soldeConges: number | null;
  mesTickets: { id: number; reference: string; titre: string; statut: string; createdAt: string }[];
  mesRendezVous: { id: number; titre: string; debut: string; lieu: string | null }[];
  mesRappels: { id: number; contactNom: string; numero: string | null; rappelLe: string }[];
};

const congeMap: Record<string, [string, string]> = {
  en_attente: ["En attente", "bg-amber-100 text-amber-700"],
  approuve: ["Approuvé", "bg-emerald-100 text-emerald-700"],
  refuse: ["Refusé", "bg-red-100 text-red-700"],
  annule: ["Annulé", "bg-gray-100 text-gray-500"],
};
const ticketMap: Record<string, [string, string]> = {
  ouvert: ["Ouvert", "bg-blue-100 text-blue-700"],
  en_cours: ["En cours", "bg-violet-100 text-violet-700"],
  en_attente: ["En attente", "bg-amber-100 text-amber-700"],
  resolu: ["Résolu", "bg-emerald-100 text-emerald-700"],
  ferme: ["Fermé", "bg-gray-100 text-gray-500"],
};

export default function SelfServicePage() {
  const { user, can } = useAuth();
  const { data, reload } = useApi<Summary>("self-service");
  const [modal, setModal] = useState<"conge" | "ticket" | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const p = data?.pointageDuJour;
  const pointerLabel = !p?.entree ? "Pointer mon arrivée" : !p.sortie ? "Pointer mon départ" : "Journée pointée";

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg((m) => m ?? { ok: true, text: ok });
      setModal(null);
      setForm({});
      reload();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.firstMessage : "Action impossible" });
    } finally {
      setBusy(false);
    }
  };

  const pointer = () =>
    run(async () => {
      const mode = /Android|iPhone|iPad/i.test(navigator.userAgent) ? "Mobile GPS" : "Web";
      const res = await api<{ message: string }>("self-service/pointer", { method: "POST", body: { mode } });
      setMsg({ ok: true, text: res.message });
    }, "Pointage enregistré");

  type Action = { label: string; icon: typeof Clock; color: string; href?: string; onClick?: () => void; disabled?: boolean };
  const actions: Action[] = [
    { label: pointerLabel, icon: Clock, onClick: pointer, disabled: !data?.employe || (!!p?.entree && !!p?.sortie), color: "bg-emerald-600" },
    { label: "Demander un congé", icon: CalendarPlus, onClick: () => setModal("conge"), disabled: !data?.employe, color: "bg-[color:var(--color-primary)]" },
    { label: "Signaler un problème informatique", icon: LifeBuoy, onClick: () => setModal("ticket"), color: "bg-blue-600" },
    ...(can("stockage") ? [{ label: "Déposer un document", icon: Upload, href: "/stockage/fichiers", color: "bg-violet-600" }] : []),
    ...(can("communication") ? [{ label: "Passer un appel / visio", icon: Phone, href: "/communication/appels", color: "bg-teal-600" }] : []),
    ...(can("secretariat") ? [{ label: "Enregistrer un contact", icon: Search, href: "/secretariat/contacts", color: "bg-amber-600" }] : []),
  ];

  const cardCls = "flex items-center gap-3 p-4 bg-white rounded-xl border border-[color:var(--color-border)] hover:shadow-md hover:border-[color:var(--color-primary)] transition-all disabled:opacity-50 disabled:hover:shadow-none";

  return (
    <ERPLayout title="Self-Service">
      <div className="max-w-[1200px] space-y-5">
        <PageHeader
          title={`Bonjour ${data?.employe?.prenom ?? user?.name.split(" ")[0] ?? ""}`}
          subtitle="Vos actions les plus fréquentes, en un clic"
          icon={Zap}
        />

        {msg && (
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
            <CheckCircle2 size={16} /> {msg.text}
          </div>
        )}
        {data && !data.employe && (
          <p className="text-sm text-[color:var(--color-muted)] bg-white border border-[color:var(--color-border)] rounded-xl px-4 py-3">
            Votre compte n&apos;est pas rattaché à une fiche employé : le pointage et les congés sont désactivés. Contactez les RH.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {actions.map((a) => {
            const inner = (
              <>
                <span className={`w-11 h-11 shrink-0 rounded-xl ${a.color} text-white flex items-center justify-center`}><a.icon size={20} /></span>
                <span className="text-sm font-medium text-left">{a.label}</span>
              </>
            );
            return a.href ? (
              <Link key={a.label} href={a.href} className={cardCls}>{inner}</Link>
            ) : (
              <button key={a.label} onClick={a.onClick} disabled={busy || a.disabled} className={cardCls}>{inner}</button>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
            <h3 className="font-semibold text-sm mb-1">Mes congés</h3>
            <p className="text-xs text-[color:var(--color-muted)] mb-3">Solde disponible : <b className="text-[color:var(--color-foreground)]">{data?.soldeConges ?? "—"} jour(s)</b></p>
            <ul className="space-y-2">
              {data?.mesConges.length === 0 && <li className="text-sm text-[color:var(--color-muted)]">Aucune demande</li>}
              {data?.mesConges.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>{c.type} · {fmtDate(c.dateDebut)} → {fmtDate(c.dateFin)}</span>
                  <Pill value={c.statut} map={congeMap} />
                </li>
              ))}
            </ul>
          </section>
          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
            <h3 className="font-semibold text-sm mb-3">Mes demandes de support</h3>
            <ul className="space-y-2">
              {data?.mesTickets.length === 0 && <li className="text-sm text-[color:var(--color-muted)]">Aucun ticket</li>}
              {data?.mesTickets.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate"><span className="font-mono text-xs text-[color:var(--color-muted)]">{t.reference}</span> {t.titre}</span>
                  <Pill value={t.statut} map={ticketMap} />
                </li>
              ))}
            </ul>
          </section>
          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><CalendarClock size={15} /> À venir</h3>
            <ul className="space-y-2 text-sm">
              {data?.mesRendezVous.map((r) => <li key={`r${r.id}`}><b>{fmtDateTime(r.debut)}</b> — {r.titre}</li>)}
              {data?.mesRappels.map((r) => (
                <li key={`a${r.id}`}>
                  <b>{fmtDateTime(r.rappelLe)}</b> — Rappeler {r.contactNom}{" "}
                  {r.numero && <a className="text-[color:var(--color-primary)]" href={`tel:${r.numero.replace(/[^\d+]/g, "")}`}>({r.numero})</a>}
                </li>
              ))}
              {data && data.mesRendezVous.length + data.mesRappels.length === 0 && <li className="text-[color:var(--color-muted)]">Rien de prévu</li>}
            </ul>
          </section>
        </div>
      </div>

      <Modal
        open={modal === "conge"}
        onClose={() => setModal(null)}
        title="Demande de congé"
        footer={
          <>
            <button onClick={() => setModal(null)} className={btnSecondary}>Annuler</button>
            <button disabled={busy} onClick={() => run(() => api("self-service/conge", { method: "POST", body: form }), "Demande envoyée aux RH")} className={btnPrimary}>
              {busy && <Loader2 size={14} className="animate-spin" />} Envoyer
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2 block text-xs text-[color:var(--color-muted)]">Type
            <select className={inputClass} value={form.type ?? ""} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="">—</option>
              {["Annuel", "Maladie", "Maternité", "Paternité", "Sans solde", "Formation", "RTT"].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="block text-xs text-[color:var(--color-muted)]">Du<input type="date" className={inputClass} value={form.dateDebut ?? ""} onChange={(e) => setForm({ ...form, dateDebut: e.target.value })} /></label>
          <label className="block text-xs text-[color:var(--color-muted)]">Au<input type="date" className={inputClass} value={form.dateFin ?? ""} onChange={(e) => setForm({ ...form, dateFin: e.target.value })} /></label>
          <label className="col-span-2 block text-xs text-[color:var(--color-muted)]">Motif<textarea rows={3} className={inputClass} value={form.motif ?? ""} onChange={(e) => setForm({ ...form, motif: e.target.value })} /></label>
        </div>
        {msg && !msg.ok && <p className="text-sm text-red-600 mt-2">{msg.text}</p>}
      </Modal>

      <Modal
        open={modal === "ticket"}
        onClose={() => setModal(null)}
        title="Signaler un problème informatique"
        footer={
          <>
            <button onClick={() => setModal(null)} className={btnSecondary}>Annuler</button>
            <button disabled={busy} onClick={() => run(() => api("self-service/ticket", { method: "POST", body: { priorite: "normale", categorie: "autre", ...form } }), "Ticket transmis au support informatique")} className={btnPrimary}>
              {busy && <Loader2 size={14} className="animate-spin" />} Envoyer
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-xs text-[color:var(--color-muted)]">Résumé<input className={inputClass} value={form.titre ?? ""} onChange={(e) => setForm({ ...form, titre: e.target.value })} placeholder="Ex. : mon imprimante ne répond plus" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-[color:var(--color-muted)]">Catégorie
              <select className={inputClass} value={form.categorie ?? "autre"} onChange={(e) => setForm({ ...form, categorie: e.target.value })}>
                {Object.entries({ materiel: "Matériel", logiciel: "Logiciel", reseau: "Réseau / internet", messagerie: "Messagerie", acces: "Accès / mot de passe", impression: "Impression", telephonie: "Téléphonie", securite: "Sécurité", autre: "Autre" }).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="block text-xs text-[color:var(--color-muted)]">Urgence
              <select className={inputClass} value={form.priorite ?? "normale"} onChange={(e) => setForm({ ...form, priorite: e.target.value })}>
                <option value="basse">Peut attendre</option>
                <option value="normale">Normale</option>
                <option value="haute">Gêne mon travail</option>
                <option value="critique">Bloquant</option>
              </select>
            </label>
          </div>
          <label className="block text-xs text-[color:var(--color-muted)]">Description<textarea rows={4} className={inputClass} value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        </div>
        {msg && !msg.ok && <p className="text-sm text-red-600 mt-2">{msg.text}</p>}
      </Modal>
    </ERPLayout>
  );
}
