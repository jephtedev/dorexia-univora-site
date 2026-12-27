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

export default function SentinellePanel({ organizations }: { organizations: OrganizationOption[] }) {
  const [organizationId, setOrganizationId] = useState(organizations[0]?.id ?? "");
  const [items, setItems] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    setError("");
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
    } catch {
      setError("Impossible de joindre Sentinelle pour le moment.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => { void refresh(); }, [refresh]);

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
    {!error && !loading && items.length === 0 && <p className="muted">Aucun événement de sécurité enregistré pour le moment.</p>}
    {loading && <p className="muted" aria-live="polite">Chargement du journal…</p>}
    <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
      {items.map((item) => <article key={item.id} style={{ border: "1px solid rgba(148,163,184,.22)", borderRadius: 12, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <strong>{item.action}</strong>
          <time className="muted" dateTime={item.createdAt}>{new Intl.DateTimeFormat("fr-CD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</time>
        </div>
        <p className="muted" style={{ margin: "6px 0 0" }}>
          {item.actor?.name || "Système"} · {item.entityType}{item.metadata.method ? " · " + item.metadata.method : ""}{item.metadata.outcome ? " · " + item.metadata.outcome : ""}
        </p>
      </article>)}
    </div>
    <p className="form-note" style={{ marginTop: 14 }}>Affichage des 20 événements les plus récents. Les alertes en temps réel et les autres catégories d’événements restent en développement.</p>
  </section>;
}
