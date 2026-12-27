"use client";

import { useCallback, useEffect, useState } from "react";

type AuditItem = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, string>;
  createdAt: string;
  actor: { id: string; name: string | null } | null;
};

type OrganizationOption = { id: string; name: string };
type SecuritySession = {
  id: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  status: "active" | "expired" | "revoked";
  user: { id: string; name: string | null };
};

export default function SentinellePanel({ organizations }: { organizations: OrganizationOption[] }) {
  const [organizationId, setOrganizationId] = useState(organizations[0]?.id ?? "");
  const [items, setItems] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [nextBeforeId, setNextBeforeId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SecuritySession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState("");
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    setError("");
    setNextBefore(null);
    setNextBeforeId(null);
    try {
      const query = new URLSearchParams({ organizationId, limit: "20" });
      const response = await fetch("/api/business/security/audit-logs?" + query.toString(), {
        credentials: "same-origin",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(response.status === 403
          ? "Votre rôle ne permet pas de consulter les journaux de cette organisation."
          : "Les journaux de sécurité sont momentanément indisponibles.");
        setItems([]);
        return;
      }
      setItems(Array.isArray(data.items) ? data.items : []);
      setNextBefore(typeof data.nextBefore === "string" ? data.nextBefore : null);
      setNextBeforeId(typeof data.nextBeforeId === "string" ? data.nextBeforeId : null);
    } catch {
      setError("Impossible de joindre Sentinelle pour le moment.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  const loadMore = useCallback(async () => {
    if (!organizationId || !nextBefore || !nextBeforeId || loading) return;
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ organizationId, limit: "20", before: nextBefore, beforeId: nextBeforeId });
      const response = await fetch("/api/business/security/audit-logs?" + query.toString(), {
        credentials: "same-origin",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) {
        setError("Impossible de charger la suite du journal de sécurité.");
        return;
      }
      const page = Array.isArray(data.items) ? data.items as AuditItem[] : [];
      setItems((current) => {
        const known = new Set(current.map((item) => item.id));
        return [...current, ...page.filter((item) => !known.has(item.id))];
      });
      setNextBefore(typeof data.nextBefore === "string" ? data.nextBefore : null);
      setNextBeforeId(typeof data.nextBeforeId === "string" ? data.nextBeforeId : null);
    } catch {
      setError("Impossible de joindre Sentinelle pour charger la suite.");
    } finally {
      setLoading(false);
    }
  }, [organizationId, nextBefore, nextBeforeId, loading]);

  const loadSessions = useCallback(async () => {
    if (!organizationId) return;
    setSessionsLoading(true);
    setSessionsError("");
    try {
      const query = new URLSearchParams({ organizationId });
      const response = await fetch("/api/business/security/sessions?" + query.toString(), {
        credentials: "same-origin",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) {
        setSessionsError("Impossible de consulter les sessions de cette organisation.");
        setSessions([]);
        return;
      }
      setSessions(Array.isArray(data.sessions) ? data.sessions as SecuritySession[] : []);
    } catch {
      setSessionsError("Sentinelle ne peut pas joindre le service des sessions.");
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, [organizationId]);

  const revokeSession = useCallback(async (sessionId: string) => {
    if (!organizationId || revokingSessionId) return;
    setRevokingSessionId(sessionId);
    setSessionsError("");
    try {
      const response = await fetch("/api/business/security/sessions", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ organizationId, sessionId }),
      });
      if (!response.ok) {
        setSessionsError(response.status === 409
          ? "Cette session est déjà révoquée."
          : "La révocation de cette session a échoué.");
        return;
      }
      await loadSessions();
      await refresh();
    } catch {
      setSessionsError("Impossible de joindre Sentinelle pour révoquer cette session.");
    } finally {
      setRevokingSessionId(null);
    }
  }, [organizationId, revokingSessionId, loadSessions, refresh]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { void loadSessions(); }, [loadSessions]);

  // Poll the protected audit endpoint while an administrator keeps the dashboard open.
  useEffect(() => {
    const timer = window.setInterval(() => {
      void refresh();
      void loadSessions();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [refresh, loadSessions]);

  if (organizations.length === 0) return null;

  return <section className="card" aria-labelledby="sentinelle-title" style={{ marginTop: 24 }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
      <div>
        <span className="eyebrow">SÉCURITÉ · SURVEILLANCE</span>
        <h2 id="sentinelle-title">Sentinelle mondiale™</h2>
        <p className="muted">Journal d’activité de sécurité. Accès réservé aux propriétaires et administrateurs.</p>
      </div>
      <button type="button" className="btn btn-outline" onClick={() => void refresh()} disabled={loading}>
        {loading ? "Actualisation…" : "Actualiser"}
      </button>
    </div>

    {organizations.length > 1 && <label style={{ display: "block", margin: "16px 0" }}>
      <span className="form-label">Organisation</span>
      <select value={organizationId} onChange={(event) => setOrganizationId(event.target.value)} style={{ display: "block", width: "100%", maxWidth: 420, padding: 12, marginTop: 6 }}>
        {organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
      </select>
    </label>}

    {error && <p role="alert" className="form-note">{error}</p>}
    {!error && items.some((item) => item.action === "auth.login_suspicious") && <div role="status" style={{ marginTop: 14, padding: 14, borderRadius: 12, border: "1px solid rgba(234, 179, 8, .55)", background: "rgba(234, 179, 8, .08)" }}><strong>Activité nécessitant une attention</strong><p className="muted" style={{ margin: "6px 0 0" }}>Sentinelle a enregistré une série de tentatives de connexion échouées. Consultez les événements ci-dessous.</p></div>}
    {!error && !loading && items.length === 0 && <p className="muted">Aucun événement de sécurité enregistré pour le moment.</p>}
    <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid rgba(148,163,184,.22)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <h3 style={{ margin: 0 }}>Sessions des membres</h3>
          <p className="muted" style={{ margin: "4px 0 0" }}>Jusqu’à 50 sessions récentes. Aucun jeton ni identifiant réseau n’est affiché.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => void loadSessions()} disabled={sessionsLoading}>
          {sessionsLoading ? "Actualisation…" : "Actualiser les sessions"}
        </button>
      </div>
      {sessionsError && <p className="form-note" role="alert">{sessionsError}</p>}
      {sessionsLoading && <p className="muted" aria-live="polite">Chargement des sessions…</p>}
      {!sessionsLoading && sessions.length === 0 && !sessionsError && <p className="muted">Aucune session enregistrée.</p>}
      <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
        {sessions.map((session) => <article key={session.id} style={{ border: "1px solid rgba(148,163,184,.22)", borderRadius: 12, padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <strong>{session.user.name || "Membre"}</strong>
            <span className="pill">{session.status === "active" ? "Active" : session.status === "expired" ? "Expirée" : "Révoquée"}</span>
          </div>
          <p className="muted" style={{ margin: "6px 0" }}>
            Créée : {new Intl.DateTimeFormat("fr-CD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(session.createdAt))}
            {" · "}Expiration : {new Intl.DateTimeFormat("fr-CD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(session.expiresAt))}
          </p>
          {session.status === "active" && <button type="button" className="btn btn-outline" onClick={() => void revokeSession(session.id)} disabled={revokingSessionId !== null}>
            {revokingSessionId === session.id ? "Révocation…" : "Révoquer cette session"}
          </button>}
        </article>)}
      </div>
    </div>

    {loading && <p className="muted" aria-live="polite">Chargement du journal…</p>}
    <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
      {items.map((item) => <article key={item.id} style={{ border: item.action === "auth.login_suspicious" ? "1px solid rgba(234, 179, 8, .65)" : "1px solid rgba(148,163,184,.22)", borderRadius: 12, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <strong>{item.action === "auth.login_suspicious" ? "⚠ ALERTE · Connexions suspectes" : item.action === "auth.login_failed" ? "Échec de connexion" : item.action === "auth.login" ? "Connexion réussie" : item.action === "auth.logout" ? "Déconnexion" : item.action}</strong>
          <time className="muted" dateTime={item.createdAt}>{new Intl.DateTimeFormat("fr-CD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</time>
        </div>
        <p className="muted" style={{ margin: "6px 0 0" }}>
          {item.actor?.name || "Système"} · {item.entityType}{item.metadata.method ? " · " + item.metadata.method : ""}{item.metadata.outcome ? " · " + item.metadata.outcome : ""}
        </p>
      </article>)}
    </div>
    {nextBefore && <div style={{ marginTop: 16 }}>
      <button type="button" className="btn btn-outline" onClick={() => void loadMore()} disabled={loading}>
        {loading ? "Chargement…" : "Charger les événements précédents"}
      </button>
    </div>}
    <p className="form-note" style={{ marginTop: 14 }}>Actualisation automatique toutes les 60 secondes pendant que ce tableau de bord reste ouvert. Les notifications push et la surveillance des autres événements restent en développement.</p>
  </section>;
}
