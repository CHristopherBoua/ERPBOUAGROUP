"use client";

import { useEffect, useRef, useState } from "react";
import { Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed, Video, PhoneCall, PhoneOff, Delete } from "lucide-react";
import { ResourcePage, Pill, fmtDateTime, opts, type Row } from "@/components/ui/ResourcePage";
import { inputClass, btnPrimary, btnSecondary } from "@/components/ui/Modal";
import { clients } from "@/lib/data/commercial";
import { ApiError } from "@/lib/api";

const CANAUX = { telephone: "Téléphone", voip: "Appel VoIP", visio: "Visioconférence" };
const STATUTS = { planifie: "Planifié", en_cours: "En cours", termine: "Terminé", manque: "Manqué", messagerie: "Messagerie", annule: "Annulé" };
const statutMap: Record<string, [string, string]> = {
  planifie: ["Planifié", "bg-blue-100 text-blue-700"],
  en_cours: ["En cours", "bg-violet-100 text-violet-700"],
  termine: ["Terminé", "bg-emerald-100 text-emerald-700"],
  manque: ["Manqué", "bg-red-100 text-red-700"],
  messagerie: ["Messagerie", "bg-amber-100 text-amber-700"],
  annule: ["Annulé", "bg-gray-100 text-gray-500"],
};

const duree = (s: unknown) => {
  const n = Number(s) || 0;
  if (!n) return "—";
  const m = Math.floor(n / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min ${String(n % 60).padStart(2, "0")} s`;
};

function DirectionIcon({ r }: { r: Row }) {
  if (r.canal === "visio") return <Video size={15} className="text-violet-600" />;
  if (r.statut === "manque") return <PhoneMissed size={15} className="text-red-600" />;
  return r.direction === "entrant" ? <PhoneIncoming size={15} className="text-emerald-600" /> : <PhoneOutgoing size={15} className="text-blue-600" />;
}

/**
 * Composeur : lance l'appel via l'application téléphonique / softphone du poste (lien tel:),
 * chronomètre la communication et l'enregistre dans le journal à la fin.
 */
function Dialer({ create }: { create: (b: Record<string, unknown>) => Promise<Row> }) {
  const [numero, setNumero] = useState("");
  const [contact, setContact] = useState("");
  const [objet, setObjet] = useState("");
  const [debut, setDebut] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const pickClient = (nom: string) => {
    setContact(nom);
    const c = clients.find((x) => x.nom === nom);
    if (c?.telephone) setNumero(c.telephone);
  };

  const call = () => {
    if (!numero.trim()) return;
    window.location.href = `tel:${numero.replace(/[^\d+]/g, "")}`;
    const t = Date.now();
    setDebut(t);
    setElapsed(0);
    setMsg(null);
    timer.current = setInterval(() => setElapsed(Math.round((Date.now() - t) / 1000)), 1000);
  };

  const hangup = async (statut: "termine" | "messagerie" | "manque") => {
    if (timer.current) clearInterval(timer.current);
    try {
      await create({
        direction: "sortant",
        canal: "telephone",
        statut,
        contactNom: contact || numero,
        numero,
        client: clients.some((c) => c.nom === contact) ? contact : null,
        objet: objet || null,
        debut: new Date(debut ?? Date.now()).toISOString().slice(0, 19),
        dureeSecondes: statut === "termine" ? elapsed : 0,
      });
      setMsg("Appel enregistré dans le journal.");
      setNumero("");
      setContact("");
      setObjet("");
    } catch (e) {
      setMsg(e instanceof ApiError ? e.firstMessage : "Enregistrement impossible");
    }
    setDebut(null);
  };

  const startVisio = async () => {
    const w = window.open("", "_blank");
    try {
      const row = await create({
        direction: "sortant", canal: "visio", statut: "en_cours", contactNom: contact || "Réunion visio",
        client: clients.some((c) => c.nom === contact) ? contact : null, objet: objet || null,
        debut: new Date().toISOString().slice(0, 19),
      });
      if (w) w.location.href = String(row.lienVisio);
    } catch (e) {
      w?.close();
      setMsg(e instanceof ApiError ? e.firstMessage : "Impossible de créer la visio");
    }
  };

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "+", "0", "#"];

  return (
    <div className="grid lg:grid-cols-[320px_1fr] gap-4">
      <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
        <p className="text-sm font-semibold mb-3 flex items-center gap-2"><PhoneCall size={16} className="text-[color:var(--color-primary)]" /> Composeur</p>
        <input value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="+225 07 00 00 00" className={`${inputClass} text-lg font-mono text-center mb-3`} />
        <div className="grid grid-cols-3 gap-2 mb-3">
          {keys.map((k) => (
            <button key={k} onClick={() => setNumero((n) => n + k)} className="py-2.5 rounded-lg bg-gray-50 hover:bg-gray-100 font-semibold">{k}</button>
          ))}
        </div>
        {debut ? (
          <div className="space-y-2">
            <p className="text-center font-mono text-2xl text-[color:var(--color-primary)]">{duree(elapsed) === "—" ? "0 min 00 s" : duree(elapsed)}</p>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => hangup("termine")} className="flex flex-col items-center gap-1 py-2 rounded-lg bg-red-600 text-white text-xs"><PhoneOff size={16} />Terminé</button>
              <button onClick={() => hangup("messagerie")} className={`${btnSecondary} flex-col text-xs`}>Messagerie</button>
              <button onClick={() => hangup("manque")} className={`${btnSecondary} flex-col text-xs`}>Pas de réponse</button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <button onClick={call} disabled={!numero.trim()} className={`${btnPrimary} flex-1 bg-emerald-600 hover:bg-emerald-500`}><Phone size={16} /> Appeler</button>
            <button onClick={() => setNumero((n) => n.slice(0, -1))} className={btnSecondary} aria-label="Effacer"><Delete size={16} /></button>
          </div>
        )}
      </div>
      <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4 space-y-3">
        <p className="text-sm font-semibold">Contexte de l&apos;appel</p>
        <label className="block">
          <span className="text-xs text-[color:var(--color-muted)]">Contact de la base clients</span>
          <input list="contacts-liste" value={contact} onChange={(e) => pickClient(e.target.value)} className={inputClass} placeholder="Rechercher un client ou prospect…" />
          <datalist id="contacts-liste">
            {clients.map((c) => <option key={c.id} value={c.nom}>{c.contact}</option>)}
          </datalist>
        </label>
        <label className="block">
          <span className="text-xs text-[color:var(--color-muted)]">Objet</span>
          <input value={objet} onChange={(e) => setObjet(e.target.value)} className={inputClass} placeholder="Relance devis, prise de rendez-vous…" />
        </label>
        <div className="flex flex-wrap gap-2 pt-1">
          <button onClick={startVisio} className={btnSecondary}><Video size={15} className="text-violet-600" /> Démarrer une visioconférence</button>
        </div>
        <p className="text-xs text-[color:var(--color-muted)]">
          L&apos;appel téléphonique s&apos;ouvre dans le softphone ou le téléphone associé au poste (lien <code>tel:</code>).
          La visioconférence crée une salle privée sécurisée (Jitsi Meet) partageable avec vos interlocuteurs.
        </p>
        {msg && <p className="text-sm text-[color:var(--color-primary)]">{msg}</p>}
      </div>
    </div>
  );
}

export default function AppelsPage() {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ResourcePage
      resource="appels"
      module="communication"
      pageTitle="Appels & Visio"
      title="Appels & visioconférences"
      icon={Phone}
      newLabel="Consigner un appel"
      searchPlaceholder="Contact, numéro, objet…"
      kpis={(rows) => [
        { label: "Appels aujourd'hui", value: rows.filter((r) => String(r.debut).slice(0, 10) === today).length, tone: "orange" },
        { label: "Appels manqués", value: rows.filter((r) => r.statut === "manque").length, tone: "red" },
        { label: "Rappels prévus", value: rows.filter((r) => r.rappelLe && String(r.rappelLe).slice(0, 10) >= today).length, tone: "gold" },
        { label: "Visioconférences", value: rows.filter((r) => r.canal === "visio").length, tone: "blue" },
      ]}
      extra={({ create }) => <Dialer create={create} />}
      filters={[
        { name: "canal", label: "Tous les canaux", options: opts(CANAUX) },
        { name: "direction", label: "Entrants & sortants", options: opts({ entrant: "Entrants", sortant: "Sortants" }) },
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
      ]}
      defaults={{ direction: "entrant", canal: "telephone", statut: "termine", debut: new Date().toISOString().slice(0, 16) }}
      columns={[
        { key: "direction", label: "", render: (r) => <DirectionIcon r={r} />, exportValue: (r) => r.direction },
        { key: "contactNom", label: "Contact", render: (r) => <span><span className="font-medium">{String(r.contactNom)}</span><span className="block text-xs text-[color:var(--color-muted)]">{String(r.client ?? r.numero ?? "")}</span></span> },
        { key: "objet", label: "Objet", className: "hidden md:table-cell" },
        { key: "debut", label: "Date", render: (r) => fmtDateTime(r.debut) },
        { key: "dureeSecondes", label: "Durée", render: (r) => duree(r.dureeSecondes) },
        { key: "agent", label: "Agent", className: "hidden lg:table-cell" },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      rowActions={(r) => (
        <span className="inline-flex gap-3">
          {r.numero ? (
            <a href={`tel:${String(r.numero).replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"><Phone size={12} /> Rappeler</a>
          ) : null}
          {r.lienVisio ? (
            <a href={String(r.lienVisio)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"><Video size={12} /> Rejoindre</a>
          ) : null}
        </span>
      )}
      fields={[
        { name: "direction", label: "Direction", type: "select", options: opts({ entrant: "Entrant", sortant: "Sortant" }), required: true },
        { name: "canal", label: "Canal", type: "select", options: opts(CANAUX), required: true },
        { name: "contactNom", label: "Interlocuteur", required: true },
        { name: "numero", label: "Numéro", type: "tel" },
        { name: "client", label: "Client / prospect lié", type: "select", options: clients.map((c) => ({ value: c.nom, label: c.nom })) },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "debut", label: "Date & heure", type: "datetime", required: true },
        { name: "dureeSecondes", label: "Durée (secondes)", type: "number" },
        { name: "objet", label: "Objet", wide: true },
        { name: "rappelLe", label: "Rappel prévu le", type: "datetime" },
        { name: "participants", label: "Participants (visio)", type: "tags" },
        { name: "notes", label: "Compte rendu", type: "textarea" },
      ]}
    />
  );
}
