"use client";

import {useEffect,useState} from "react";

type SavedProject={id:string;name:string;domain:string;problem:string;target:string;solution:string;brief:string;updatedAt:number};

export default function LabBuilder(){
  const[name,setName]=useState("");
  const[domain,setDomain]=useState("Technologie numérique");
  const[problem,setProblem]=useState("");
  const[target,setTarget]=useState("");
  const[solution,setSolution]=useState("");
  const[status,setStatus]=useState("");
  const[brief,setBrief]=useState("");
  const[activeId,setActiveId]=useState<string|null>(null);
  const[savedProjects,setSavedProjects]=useState<SavedProject[]>([]);

  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem("du-lab-projects")||"[]");
      if(Array.isArray(saved))setSavedProjects(saved.filter((item):item is SavedProject=>Boolean(item)&&typeof item.id==="string"&&typeof item.name==="string"&&typeof item.brief==="string"));
      const legacy=localStorage.getItem("du-lab-brief");
      if(legacy&&!Array.isArray(saved))setBrief(legacy);
    }catch{setSavedProjects([])}
  },[]);

  function generate(){
    if(!name.trim()||!problem.trim()){
      setStatus("Indiquez au minimum le nom du projet et le problème à résoudre.");
      return;
    }
    const generated="FICHE DE PROJET — DORÉXIAUNIVORA\n\nProjet : "+name.trim()+"\nDomaine : "+domain+"\nProblème : "+problem.trim()+"\nPublic concerné : "+(target.trim()||"À préciser")+"\nPiste de solution : "+(solution.trim()||"À définir")+"\n\nProchaines étapes : préciser le besoin, vérifier les ressources, définir un prototype, tester et améliorer.";
    setBrief(generated);
    setStatus("Fiche générée. Vous pouvez la copier ou l’enregistrer sur cet appareil.");
  }

  async function copy(){
    if(!brief){setStatus("Générez ou ouvrez d’abord une fiche.");return}
    try{await navigator.clipboard.writeText(brief);setStatus("Fiche copiée.")}
    catch{setStatus("Copie indisponible. Sélectionnez le texte de la fiche.")}
  }

  function download(){
    if(!brief){setStatus("Générez ou ouvrez d’abord une fiche.");return}
    try{
      const safeName=(name.trim()||"projet").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").toLowerCase()||"projet";
      const blob=new Blob([brief],{type:"text/plain;charset=utf-8"});
      const objectUrl=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.href=objectUrl;
      link.download="fiche-"+safeName+".txt";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      setStatus("Téléchargement de la fiche lancé.");
    }catch{setStatus("Le téléchargement n’a pas pu être lancé sur cet appareil.")}
  }

  function save(){
    if(!brief){setStatus("Générez ou ouvrez d’abord une fiche.");return}
    const project:SavedProject={id:activeId||String(Date.now()),name:name.trim()||"Projet sans titre",domain,problem,target,solution,brief,updatedAt:Date.now()};
    const next=[project,...savedProjects.filter(item=>item.id!==project.id)];
    try{
      localStorage.setItem("du-lab-projects",JSON.stringify(next));
      setSavedProjects(next);
      setActiveId(project.id);
      setStatus("Fiche enregistrée sur cet appareil. Elle n’est pas envoyée sur Internet.");
    }catch{setStatus("Enregistrement impossible : vérifiez l’espace disponible dans le navigateur.")}
  }

  function openProject(project:SavedProject){
    setName(project.name);setDomain(project.domain);setProblem(project.problem);setTarget(project.target);setSolution(project.solution);setBrief(project.brief);setActiveId(project.id);
    setStatus("Fiche ouverte. Modifiez-la puis enregistrez pour conserver les changements.");
  }

  function removeProject(id:string){
    const next=savedProjects.filter(item=>item.id!==id);
    try{
      localStorage.setItem("du-lab-projects",JSON.stringify(next));
      setSavedProjects(next);
      if(activeId===id){setActiveId(null);setBrief("");}
      setStatus("Fiche supprimée de cet appareil.");
    }catch{setStatus("La suppression n’a pas pu être enregistrée.")}
  }

  function newProject(){
    setName("");setDomain("Technologie numérique");setProblem("");setTarget("");setSolution("");setBrief("");setActiveId(null);setStatus("Nouvelle fiche prête.");
  }

  return <div className="section">
    <div className="grid-2">
      <div className="card">
        <h3>Nouvelle fiche de projet</h3>
        <label htmlFor="project-name">Nom du projet</label>
        <input id="project-name" className="field" value={name} onChange={e=>setName(e.target.value)} placeholder="Ex. Réseau informatique scolaire"/>
        <label htmlFor="project-domain">Domaine</label>
        <select id="project-domain" className="field" value={domain} onChange={e=>setDomain(e.target.value)}>{["Technologie numérique","Réseaux informatiques","Électricité et énergie","Éducation","Innovation communautaire"].map(x=><option key={x}>{x}</option>)}</select>
        <label htmlFor="project-problem">Problème à résoudre</label>
        <textarea id="project-problem" className="field" rows={3} value={problem} onChange={e=>setProblem(e.target.value)} placeholder="Décrivez le besoin concret..."/>
        <label htmlFor="project-target">Public concerné</label>
        <input id="project-target" className="field" value={target} onChange={e=>setTarget(e.target.value)} placeholder="Qui utilisera la solution ?"/>
        <label htmlFor="project-solution">Piste de solution</label>
        <textarea id="project-solution" className="field" rows={3} value={solution} onChange={e=>setSolution(e.target.value)} placeholder="Votre première idée..."/>
        <div className="actions">
          <button type="button" className="btn btn-dark" onClick={generate}>Générer la fiche</button>
          <button type="button" className="btn btn-light" onClick={newProject}>Nouvelle fiche</button>
        </div>
        <p className="form-note" role="status">{status}</p>
      </div>
      <div className="card">
        <h3>Votre fiche de cadrage</h3>
        <textarea className="field" rows={15} readOnly value={brief} placeholder="La fiche générée ou ouverte apparaîtra ici." aria-label="Contenu de la fiche de projet"/>
        <div className="actions">
          <button type="button" className="btn btn-dark" onClick={copy}>Copier</button>
          <button type="button" className="btn btn-light" onClick={save}>Enregistrer localement</button>
          <button type="button" className="btn btn-light" onClick={download}>Télécharger .txt</button>
        </div>
        <div className="divider-space"/>
        <h3>Mes fiches enregistrées ({savedProjects.length})</h3>
        {savedProjects.length===0?<p className="form-note">Aucune fiche enregistrée sur cet appareil pour le moment.</p>:<div className="saved-project-list">{savedProjects.map(project=><article className="notice" key={project.id}>
          <strong>{project.name}</strong>
          <p>{project.domain} · Modifiée le {new Date(project.updatedAt).toLocaleDateString("fr-FR")}</p>
          <div className="actions">
            <button type="button" className="btn btn-light" onClick={()=>openProject(project)}>Ouvrir</button>
            <button type="button" className="btn btn-light" onClick={()=>removeProject(project.id)} aria-label={"Supprimer la fiche "+project.name}>Supprimer</button>
          </div>
        </article>)}</div>}
        <p className="form-note">Les fiches restent dans le stockage local de ce navigateur. Elles ne sont ni synchronisées entre appareils ni sauvegardées sur un serveur.</p>
      </div>
    </div>
  </div>;
}
