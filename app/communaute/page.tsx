import type {Metadata} from "next";
import Link from "next/link";

export const metadata:Metadata={title:"Communauté"};

export default function Communaute(){
  return <>
    <section className="page-hero"><div className="container">
      <div className="breadcrumb">DORÉXIAUNIVORA / Communauté</div>
      <h1>Construire et apprendre ensemble.</h1>
      <p>Un espace destiné aux échanges, à l’entraide et aux collaborations autour des projets et des compétences.</p>
    </div></section>
    <section className="section"><div className="container grid-2">
      <article className="card">
        <span className="pill">En préparation</span>
        <h3>Ce qui est prévu</h3>
        <ul className="list">
          <li>Profils membres et espaces thématiques</li>
          <li>Partage de projets et retours d’expérience</li>
          <li>Groupes de travail et entraide</li>
          <li>Règles de sécurité et modération</li>
        </ul>
      </article>
      <article className="card">
        <span className="pill">Pas encore ouvert</span>
        <h3>Pourquoi l’espace n’est-il pas activé ?</h3>
        <p>Une communauté en ligne nécessite des comptes sécurisés, une base de données, des règles de confidentialité, des outils de modération et une gestion des signalements. Ces services ne sont pas encore installés.</p>
        <p className="muted">Aucun formulaire fictif : cette page informe sur l’état réel du projet.</p>
        <div className="actions">
          <Link className="btn btn-dark" href="/contact">Voir les canaux de contact</Link>
          <Link className="btn btn-light" href="/projets">Découvrir les projets</Link>
        </div>
      </article>
    </div></section>
  </>;
}
