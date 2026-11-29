"use client";

import { useEffect, useState } from "react";
import { Settings, KeyRound, Smartphone, BellRing, Loader2, CheckCircle2, LogOut, Download } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { inputClass, btnPrimary, btnSecondary } from "@/components/ui/Modal";
import { fmtDateTime } from "@/components/ui/ResourcePage";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import { api, ApiError } from "@/lib/api";

type Session = { id: number; nom: string; derniereUtilisation: string | null; creeeLe: string; courante: boolean };
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void> };

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

function PushCard() {
  const { data } = useApi<{ push: { active: boolean; publicKey: string | null } }>("notifications");
  const [state, setState] = useState<"inconnu" | "actif" | "inactif" | "refuse" | "indisponible">("inconnu");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setState("indisponible");
      if (Notification.permission === "denied") return setState("refuse");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "actif" : "inactif");
    })();
  }, []);

  const enable = async () => {
    if (!data?.push.publicKey) return;
    setBusy(true);
    setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState("refuse");
        return;
      }
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(data.push.publicKey) });
      await api("notifications/push", { method: "POST", body: sub.toJSON() });
      setState("actif");
      await api("notifications/test", { method: "POST" });
      setMsg("Notifications activées : une notification de test vient d'être envoyée.");
    } catch (e) {
      setMsg(e instanceof ApiError ? e.firstMessage : "Activation impossible sur ce navigateur.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await api("notifications/push", { method: "DELETE", body: { endpoint: sub.endpoint } }).catch(() => {});
      await sub.unsubscribe();
    }
    setState("inactif");
  };

  return (
    <section id="notifications" className="bg-white rounded-xl border border-[color:var(--color-border)] p-5 space-y-3">
      <h3 className="font-semibold flex items-center gap-2"><BellRing size={17} className="text-[color:var(--color-primary)]" /> Notifications push</h3>
      <p className="text-sm text-[color:var(--color-muted)]">Recevez les alertes critiques, validations de congés et tickets assignés même quand l&apos;application est fermée.</p>
      {!data?.push.active ? (
        <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Le serveur n&apos;a pas encore de clés VAPID configurées (commande <code>php artisan erp:vapid</code>).</p>
      ) : state === "indisponible" ? (
        <p className="text-sm text-[color:var(--color-muted)]">Ce navigateur ne prend pas en charge les notifications push. Sur iPhone, installez d&apos;abord l&apos;application sur l&apos;écran d&apos;accueil.</p>
      ) : state === "refuse" ? (
        <p className="text-sm text-red-600">Les notifications sont bloquées pour ce site dans les réglages du navigateur.</p>
      ) : state === "actif" ? (
        <div className="flex items-center gap-3"><span className="flex items-center gap-1 text-sm text-emerald-700"><CheckCircle2 size={16} /> Activées sur cet appareil</span><button onClick={disable} className={btnSecondary}>Désactiver</button></div>
      ) : (
        <button onClick={enable} disabled={busy} className={btnPrimary}>{busy && <Loader2 size={14} className="animate-spin" />} Activer sur cet appareil</button>
      )}
      {msg && <p className="text-sm text-[color:var(--color-primary)]">{msg}</p>}
    </section>
  );
}

export default function ComptePage() {
  const { user, logout } = useAuth();
  const { data: sessions, reload } = useApi<{ data: Session[] }>("auth/sessions");
  const [pwd, setPwd] = useState({ currentPassword: "", password: "", passwordConfirmation: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  const changePwd = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api("auth/mot-de-passe", { method: "PUT", body: pwd });
      setMsg({ ok: true, t: "Mot de passe modifié. Vos autres appareils ont été déconnectés." });
      setPwd({ currentPassword: "", password: "", passwordConfirmation: "" });
      reload();
    } catch (err) {
      setMsg({ ok: false, t: err instanceof ApiError ? err.firstMessage : "Modification impossible" });
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: number) => {
    await api(`auth/sessions/${id}`, { method: "DELETE" });
    reload();
  };

  return (
    <ERPLayout title="Mon compte">
      <div className="max-w-[1100px] space-y-5">
        <PageHeader title="Profil & sécurité" subtitle={`${user?.name} · ${user?.email} · ${user?.roleLabel}`} icon={Settings} />
        <div className="grid lg:grid-cols-2 gap-4">
          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-5">
            <h3 className="font-semibold flex items-center gap-2 mb-3"><KeyRound size={17} className="text-[color:var(--color-primary)]" /> Changer de mot de passe</h3>
            <form onSubmit={changePwd} className="space-y-3">
              <input type="password" autoComplete="current-password" placeholder="Mot de passe actuel" className={inputClass} value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} required />
              <input type="password" autoComplete="new-password" placeholder="Nouveau mot de passe (10 car., Aa, 0-9)" className={inputClass} value={pwd.password} onChange={(e) => setPwd({ ...pwd, password: e.target.value })} required />
              <input type="password" autoComplete="new-password" placeholder="Confirmation" className={inputClass} value={pwd.passwordConfirmation} onChange={(e) => setPwd({ ...pwd, passwordConfirmation: e.target.value })} required />
              <button disabled={busy} className={btnPrimary}>{busy && <Loader2 size={14} className="animate-spin" />} Mettre à jour</button>
              {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.t}</p>}
            </form>
          </section>

          <PushCard />

          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-5">
            <h3 className="font-semibold flex items-center gap-2 mb-3"><Smartphone size={17} className="text-[color:var(--color-primary)]" /> Appareils connectés</h3>
            <ul className="divide-y divide-[color:var(--color-border)]">
              {sessions?.data.map((s) => (
                <li key={s.id} className="py-2 flex items-center gap-3 text-sm">
                  <div className="flex-1 min-w-0">
                    <p className="truncate">{s.nom}</p>
                    <p className="text-xs text-[color:var(--color-muted)]">Dernière activité : {fmtDateTime(s.derniereUtilisation ?? s.creeeLe)}</p>
                  </div>
                  {s.courante ? <span className="text-xs text-emerald-700">Cet appareil</span> : <button onClick={() => revoke(s.id)} className="text-xs text-red-600 hover:underline">Déconnecter</button>}
                </li>
              ))}
            </ul>
            <button onClick={logout} className={`${btnSecondary} mt-3`}><LogOut size={14} /> Se déconnecter</button>
          </section>

          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-5 space-y-3">
            <h3 className="font-semibold flex items-center gap-2"><Download size={17} className="text-[color:var(--color-primary)]" /> Application & mode hors ligne</h3>
            <p className="text-sm text-[color:var(--color-muted)]">
              Installez BOUA ERP comme une application. Les pages et données déjà consultées restent disponibles sans internet (lecture seule).
            </p>
            {installEvt ? (
              <button onClick={() => installEvt.prompt()} className={btnPrimary}><Download size={14} /> Installer l&apos;application</button>
            ) : (
              <p className="text-xs text-[color:var(--color-muted)]">Utilisez le menu du navigateur « Installer l&apos;application » / « Ajouter à l&apos;écran d&apos;accueil ».</p>
            )}
          </section>
        </div>
      </div>
    </ERPLayout>
  );
}
