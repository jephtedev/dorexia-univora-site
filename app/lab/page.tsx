import type {Metadata} from "next";
import LabBuilder from "./lab-builder";
import PracticalTools from "./practical-tools";
import NetworkPlanner from "./network-planner";

export const metadata:Metadata={title:"UNIVORA Lab"};

export default function Lab(){
  return <>
    <section className="page-hero"><div className="container">
      <div className="breadcrumb">DORÉXIAUNIVORA / UNIVORA Lab</div>
      <h1>Une idée mérite un cadre pour devenir un projet.</h1>
      <p>Un espace pratique pour apprendre, faire des estimations et structurer vos premières idées techniques.</p>
    </div></section>
    <section className="section"><div className="container">
      <div className="notice">Transparence : les calculateurs fonctionnent dans votre navigateur. Les fiches de projet peuvent être enregistrées localement sur cet appareil ; elles ne sont pas envoyées vers un serveur.</div>
      <PracticalTools/>
      <div className="divider-space"/>
      <NetworkPlanner/>
      <div className="divider-space"/>
      <div className="section-heading"><div className="eyebrow">Conception de projets</div><h2>Donnez une structure à votre idée</h2><p>Préparez une première fiche de cadrage avant de passer au prototype.</p></div>
      <LabBuilder/>
    </div></section>
  </>;
}