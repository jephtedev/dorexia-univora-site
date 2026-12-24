import Link from "next/link";

const offers=[
 {icon:"⌘",title:"UNIVORA Learning",text:"Des leçons guidées et des exercices pour développer des compétences numériques et techniques.",href:"/learning",cta:"Commencer à apprendre"},
 {icon:"⚙",title:"UNIVORA Lab",text:"Des calculateurs pratiques et un espace pour structurer une idée ou préparer un projet.",href:"/lab",cta:"Explorer les outils"},
 {icon:"◎",title:"Communauté",text:"Un espace d’échange et de collaboration encore en préparation.",href:"/communaute",cta:"Voir son avancement"}
];

export default function Home(){
 return <main className="home-horizontal">
  <nav className="home-dots" aria-label="Navigation des panneaux d’accueil">
   <a href="#accueil" aria-label="Accueil">01</a><a href="#espaces" aria-label="Nos espaces">02</a><a href="#engagement" aria-label="Notre engagement">03</a><a href="#rejoindre" aria-label="Nous rejoindre">04</a>
  </nav>
  <div className="home-track">
   <section id="accueil" className="home-slide hero">
    <div className="container hero-grid"><div><div className="eyebrow">Technologie · Apprentissage · Innovation</div><h1>L’avenir se construit <span className="gold">ensemble.</span></h1><p>DORÉXIAUNIVORA développe des initiatives qui rapprochent la technologie des personnes, encouragent l’apprentissage et transforment les idées en projets concrets.</p><div className="actions"><Link className="btn btn-primary" href="/domaines">Découvrir nos domaines</Link><Link className="btn btn-outline" href="/vision">Notre vision</Link></div><p className="swipe-hint">Faites glisser horizontalement pour découvrir les espaces <span aria-hidden="true">→</span></p></div><aside className="hero-panel"><div className="eyebrow">Notre mission</div><strong>Faire grandir l’humanité.</strong><p>Nous construisons progressivement un écosystème utile, accessible et tourné vers l’avenir.</p><div className="hero-stat"><b>01</b><span>Une initiative technologique indépendante<br/>en développement à Kinshasa, RDC</span></div></aside></div>
   </section>
   <section id="espaces" className="home-slide section"><div className="container"><div className="section-heading"><div className="eyebrow">Un écosystème en construction</div><h2>Des espaces pensés pour passer à l’action.</h2><p>Chaque espace a une vocation claire. Les fonctionnalités disponibles sont distinguées des services encore en préparation.</p></div><div className="grid-3">{offers.map(o=><article className="card" key={o.title}><div className="card-icon">{o.icon}</div><h3>{o.title}</h3><p>{o.text}</p><Link className="text-link" href={o.href}>{o.cta} →</Link></article>)}</div><p className="swipe-hint dark-hint">Poursuivez vers la droite <span aria-hidden="true">→</span></p></div></section>
   <section id="engagement" className="home-slide section section-soft"><div className="container grid-2"><div className="section-heading"><div className="eyebrow">Notre engagement</div><h2>La technologie doit être utile, compréhensible et accessible.</h2><p>Nous privilégions des outils concrets, une information honnête et une progression par étapes. Les services annoncés comme étant en développement ne sont pas présentés comme déjà opérationnels.</p><Link className="btn btn-dark" href="/vision">Lire notre vision</Link></div><div className="card"><div className="eyebrow">DORÉXIAUNIVORA</div><h3>L’innovation ne s’arrête jamais.</h3><p>Une initiative en développement autour de plusieurs axes :</p><ul className="list"><li>Technologie et solutions numériques</li><li>Formation et montée en compétences</li><li>Expérimentation et accompagnement de projets</li><li>Collaboration et impact humain</li></ul></div></div></section>
   <section id="rejoindre" className="home-slide section"><div className="container"><div className="section-heading"><div className="eyebrow">Rejoindre le mouvement</div><h2>Une idée, une question, une collaboration ?</h2><p>Découvrez les espaces en cours de construction et retrouvez les canaux publics actuellement disponibles.</p></div><div className="actions"><Link className="btn btn-dark" href="/contact">Nous contacter</Link><a className="btn btn-light" href="https://www.facebook.com/1416793551519087/" target="_blank" rel="noreferrer">Facebook</a><a className="btn btn-light" href="https://www.youtube.com/channel/UCBzQC4ABkTiA3OsAjPIJXrQ" target="_blank" rel="noreferrer">YouTube</a></div><p className="swipe-hint dark-hint">DORÉXIAUNIVORA — L’avenir se construit ensemble.</p></div></section>
  </div>
 </main>;
}
