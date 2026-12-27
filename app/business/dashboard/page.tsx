import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import LogoutButton from "../logout-button";
import SentinellePanel from "./sentinelle-panel";

export const metadata: Metadata = { title: "Mon espace — UNIVORA BUSINESS" };

const roleNames: Record<string, string> = {
  OWNER: "Propriétaire",
  ADMIN: "Administrateur",
  ACCOUNTANT: "Comptable",
  SALES: "Commercial",
  INVENTORY: "Gestionnaire de stock",
  VIEWER: "Lecture seule",
};

export default async function BusinessDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/business/login");

  return <section className="section business-dashboard">
    <div className="container">
      <div className="business-dashboard-head">
        <div>
          <span className="eyebrow">ESPACE SÉCURISÉ · SESSION ACTIVE</span>
          <h1>Bonjour {user.name || "et bienvenue"}.</h1>
          <p className="muted">Vous êtes connecté avec {user.email}.</p>
        </div>
        <LogoutButton />
      </div>
      <div className="notice">
        Votre session est vérifiée côté serveur. Les modules de gestion métier sont encore en cours de construction : aucune opération commerciale n’est activée ici.
      </div>
      <div className="section-heading" style={{ marginTop: 38 }}>
        <h2>Vos organisations</h2>
        <p>Les organisations auxquelles votre compte est rattaché.</p>
      </div>
      <div className="grid-2">
        {user.memberships.map((membership) => <article className="card" key={membership.id}>
          <span className="pill">{roleNames[membership.role] || membership.role}</span>
          <h3>{membership.organization.name}</h3>
          <p className="muted">Identifiant d’espace : {membership.organization.slug}</p>
        </article>)}
        {user.memberships.length === 0 && <article className="card"><p>Aucune organisation n’est actuellement associée à ce compte.</p></article>}
      </div>
      <SentinellePanel organizations={user.memberships.filter((membership) => membership.role === "OWNER" || membership.role === "ADMIN").map((membership) => ({ id: membership.organization.id, name: membership.organization.name }))} />
      <div className="card" style={{ marginTop: 24 }}>
        <h2>Prochaines étapes</h2>
        <ul className="list">
          <li>Finaliser la configuration de la base PostgreSQL de développement.</li>
          <li>Activer l’envoi des e-mails de vérification et de récupération.</li>
          <li>Construire les modules clients, catalogue, devis, factures, paiements et stocks.</li>
        </ul>
      </div>
    </div>
  </section>;
}
