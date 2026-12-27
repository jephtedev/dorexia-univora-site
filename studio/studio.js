(() => {
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const labels={video:"VIDÉO & CINÉMA",audio:"MUSIQUE & AUDIO",image:"IMAGES & DESIGN",voice:"VOIX & NARRATION"};
const desc={video:"Préparez un film, un clip, une bande-annonce ou une vidéo courte.",audio:"Préparez une composition musicale, une ambiance ou un effet sonore.",image:"Préparez une affiche, une illustration ou un concept visuel.",voice:"Préparez une narration, une voix off ou des dialogues."};
const icons={video:"▶",audio:"♫",image:"▧",voice:"◉"};
let projects=[],active=null;
try{projects=JSON.parse(localStorage.getItem("univora-studio-projects")||"[]")}catch(e){projects=[]}
function save(){localStorage.setItem("univora-studio-projects",JSON.stringify(projects))}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2500)}
function esc(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function card(p){return '<article class="projectcard"><div class="projecttop"><span class="kind">'+(icons[p.type]||"◇")+' &nbsp;'+(labels[p.type]||"PROJET")+'</span><small class="eyebrow">BROUILLON</small></div><h3>'+esc(p.name)+'</h3><p>'+esc(p.brief||desc[p.type]||"Projet créatif")+'</p><div class="projectfoot"><small>'+new Date(p.createdAt).toLocaleDateString("fr-FR")+'</small><button data-open="'+esc(p.id)+'">Ouvrir →</button></div></article>'}
function render(){ $("#recent").innerHTML=projects.slice(0,3).map(card).join("");const term=($("#search").value||"").toLowerCase(),type=$("#filter").value;const list=projects.filter(p=>(type==="all"||p.type===type)&&(p.name+" "+p.brief).toLowerCase().includes(term));$("#all").innerHTML=list.map(card).join("");$("#empty").hidden=list.length>0}
function view(name){$$(".view").forEach(v=>v.classList.remove("active"));$("#"+name).classList.add("active");$$(".nav").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#crumb").textContent=({home:"Vue d’ensemble",projects:"Mes projets",create:"Nouvelle création",detail:"Espace de production"})[name]||name;$("#sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"})}
function start(type){$("#dialog").close();$("#type").value=type;$("#createTitle").textContent="Créer "+({video:"une vidéo",audio:"un projet audio",image:"un visuel",voice:"une narration"}[type]);$("#createDesc").textContent=desc[type];$("#projectForm").reset();$("#type").value=type;view("create");$("#name").focus()}
function openProject(id){active=projects.find(p=>p.id===id);if(!active)return;$("#detailName").textContent=active.name;$("#detailMeta").textContent=(labels[active.type]||"PROJET")+" · "+new Date(active.createdAt).toLocaleDateString("fr-FR");$("#detailBrief").textContent=active.brief||desc[active.type];$("#mediaList").innerHTML="";view("detail")}
$$(".nav").forEach(b=>b.addEventListener("click",()=>{const v=b.dataset.view;if(["video","audio","image","voice"].includes(v))start(v);else if(v==="timeline")toast("L’atelier de montage sera activé dans une prochaine étape.");else view(v)}));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>view(b.dataset.go)));
$$("[data-create]").forEach(b=>b.addEventListener("click",()=>start(b.dataset.create)));
["#newTop","#newHero","#newList","#emptyNew"].forEach(s=>$(s).addEventListener("click",()=>$("#dialog").showModal()));
$("#projectForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#name").value.trim();if(!name)return;const p={id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),name,type:$("#type").value,brief:$("#brief").value.trim(),format:$("#format").value,language:$("#language").value,createdAt:new Date().toISOString()};projects.unshift(p);save();render();$("#projectForm").reset();toast("Espace de projet créé.");openProject(p.id)});
$("#search").addEventListener("input",render);$("#filter").addEventListener("change",render);
document.addEventListener("click",e=>{const b=e.target.closest("[data-open]");if(b)openProject(b.dataset.open)});
$("#menu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#upload").addEventListener("click",()=>$("#media").click());
$("#media").addEventListener("change",e=>{[...e.target.files].forEach(f=>{const n=document.createElement("span");n.className="mediaitem";n.textContent=f.name+" · "+Math.max(1,Math.round(f.size/1024))+" Ko";$("#mediaList").append(n)});if(e.target.files.length)toast(e.target.files.length+" média(s) ajouté(s) à cette session.")});
$$("[data-tool]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.tool;if(k==="media")$("#media").click();else toast(({timeline:"La timeline sera développée dans la prochaine étape.",script:"L’éditeur de scénario sera ajouté dans la prochaine étape.",export:"Les formats d’export seront configurés avec le moteur de rendu."})[k]||"Fonction en préparation.")}));
render();
})();