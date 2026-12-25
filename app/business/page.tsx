import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "UNIVORA BUSINESS",
  description: "Un espace de gestion pour les commerces et petites entreprises.",
};

const features = [
  "Clients et catalogue de produits ou services",
  "Devis, factures et suivi des paiements",
  "Dépenses et gestion simple des stocks",
  "Tableau de bord et rapports par devise",
];

export default function UnivoraBusinessPage() {
  return <>
    <section className="page-hero">
      <div className="container">
        <span className="breadcrumb">SOLUTION PROFESSIONNELLE · EN DÉVELOPPEMENT</span>
        <h1>La gestion de votre activité, dans un seul espace.</h1>
        <p>UNIVORA BUSINESS est conçu pour aider les commerces, prestataires et entrepreneurs à organiser leurs opérations quotidiennes avec plus de clarté.</p>
        <div className="actions">
          <Link className="btn btn-primary" href="/business/register">Créer un espace de test</Link>
          <Link className="btn btn-outline" href="/univora-business-demo">Explorer la démonstration</Link>
        </div>
      </div>
    </section>
    <section className="section">
      <div className="container">
        <div className="section-heading">
          <span className="eyebrow">LES FONCTIONNALITÉS PRÉVUES</span>
          <h2>Une base pour mieux piloter votre entreprise.</h2>
          <p>Les modules sont construits progressivement. Les fonctions ci-dessous décrivent le périmètre du produit, pas une disponibilité déjà garantie.</p>
        </div>
        <div className="grid-2">
          {features.map((feature, index) => <article className="card" key={feature}>
            <span className="pill">0{index + 1}</span>
            <h3>{feature}</h3>
          </article>)}
        </div>
      </div>
    </section>
    <section className="section section-soft">
      <div className="container">
        <div className="card">
          <h2>Accéder à votre compte</h2>
          <p>Vous avez déjà créé un compte de test ? Connectez-vous pour poursuivre le parcours d’authentification.</p>
          <div className="actions">
            <Link className="btn btn-dark" href="/business/login">Se connecter</Link>
            <Link className="btn btn-light" href="/business/forgot-password">Mot de passe oublié</Link>
          </div>
          <p className="form-note">Important : aucun e-mail automatique n’est encore envoyé. La base PostgreSQL et le fournisseur d’e-mail doivent être configurés avant une utilisation réelle.</p>
        </div>
      </div>
    </section>
  </>;
}
