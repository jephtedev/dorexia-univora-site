import type {Metadata} from "next";
import Link from "next/link";

export const metadata:Metadata={title:"Projets"};

const projects=[
  {name:"DORÉXIAUNIVORA",description:"Écosystème technologique et d’apprentissage.",status:"Initiative en développement.",href:"/vision",action:"Découvrir la vision"},
  {name:"UNIVORA Learning",description:"Parcours d’apprentissage numériques.",status:"Premiers modules consultables.",href:"/learning",action:"Explorer les leçons"},
  {name:"UNIVORA Lab",description:"Atelier de cadrage et d’expérimentation.",status:"Outils et générateur local disponibles.",href:"/lab",action:"Ouvrir le laboratoire"},
  {name:"Outils techniques",description:"Calculateurs et outils pédagogiques.",status:"Prototypes utilisables dans le navigateur.",href:"/lab",action:"Tester les outils"}
];

export default function Projets(){
  return <>
    <section className="page-hero"><div className="container">
      <div className="breadcrumb">DORÉXIAUNIVORA / Projets</div>
      <h1>Des idées en cours de transformation.</h1>
      <p>Suivez les initiatives et accédez directement aux espaces déjà consultables.</p>
    </div></section>
    <section className="section"><div className="container grid-2">
      {projects.map(project=><article className="card" key={project.name}>
        <span className="pill">{project.status}</span>
        <h3>{project.name}</h3>
        <p>{project.description}</p>
        <Link className="text-link" href={project.href}>{project.action} →</Link>
      </article>)}
    </div></section>
  </>;
}
