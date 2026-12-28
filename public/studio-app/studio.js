(() => {
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const labels={video:"VIDÉO & CINÉMA",audio:"MUSIQUE & AUDIO",image:"IMAGES & DESIGN",voice:"VOIX & NARRATION"};
const desc={video:"Préparez un film, un clip, une bande-annonce ou une vidéo courte.",audio:"Préparez une composition musicale, une ambiance ou un effet sonore.",image:"Préparez une affiche, une illustration ou un concept visuel.",voice:"Préparez une narration, une voix off ou des dialogues."};
const icons={video:"▶",audio:"♫",image:"▧",voice:"◉"};
const productionLabels={film:"FILM",short:"COURT MÉTRAGE","family-series":"SÉRIE FAMILIALE ÉDUCATIVE","educational-series":"SÉRIE ÉDUCATIVE",documentary:"DOCUMENTAIRE","music-video":"CLIP MUSICAL","web-series":"WEB-SÉRIE","social-video":"VIDÉO COURTE","original-music":"MUSIQUE ORIGINALE",soundtrack:"BANDE ORIGINALE",podcast:"PODCAST","visual-campaign":"CAMPAGNE VISUELLE"};
const workflowSteps=[["concept","Concept & direction"],["script","Scénario / composition"],["storyboard","Storyboard & séquences"],["assets","Médias & ressources"],["edit","Montage / arrangement"],["sound","Son, voix & musique"],["export","Contrôle qualité & export"]];
let projects=[],active=null;
try{projects=JSON.parse(localStorage.getItem("univora-studio-projects")||"[]")}catch(e){projects=[]}
function save(){localStorage.setItem("univora-studio-projects",JSON.stringify(projects))}
function ensureScenes(p){if(!Array.isArray(p.scenes))p.scenes=[];return p.scenes}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2500)}
function esc(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function card(p){return '<article class="projectcard"><div class="projecttop"><span class="kind">'+(icons[p.type]||"◇")+' &nbsp;'+(labels[p.type]||"PROJET")+'</span><small class="eyebrow">BROUILLON</small></div><h3>'+esc(p.name)+'</h3><p>'+esc(p.brief||desc[p.type]||"Projet créatif")+'</p><div class="projectfoot"><small>'+new Date(p.createdAt).toLocaleDateString("fr-FR")+'</small><button data-open="'+esc(p.id)+'">Ouvrir →</button></div></article>'}
function render(){ $("#recent").innerHTML=projects.slice(0,3).map(card).join("");const term=($("#search").value||"").toLowerCase(),type=$("#filter").value;const list=projects.filter(p=>(type==="all"||p.type===type)&&(p.name+" "+p.brief).toLowerCase().includes(term));$("#all").innerHTML=list.map(card).join("");$("#empty").hidden=list.length>0}
function renderSeriesManager(){if(!active)return;const isSeries=["family-series","educational-series","web-series"].includes(active.productionType);$("#seriesManager").hidden=!isSeries;if(!isSeries)return;if(!Array.isArray(active.episodes))active.episodes=[];$("#episodeCount").textContent=active.episodes.length+" épisode"+(active.episodes.length>1?"s":"");$("#episodeList").innerHTML=active.episodes.length?active.episodes.map((ep,i)=>'<article class="episode-card"><div class="episode-index">S'+String(ep.season||1).padStart(2,"0")+' · E'+String(i+1).padStart(2,"0")+'</div><div class="episode-card-body"><h3>'+esc(ep.title)+'</h3><p>'+esc(ep.summary||"Résumé à compléter")+'</p><small>Objectif : '+esc(ep.objective||"À définir")+'</small></div><button type="button" class="ghost" data-episode-delete="'+esc(ep.id)+'">Retirer</button></article>').join(""):'<div class="scene-empty">Aucun épisode pour le moment. Ajoutez le premier épisode de votre série.</div>';}
function renderWorkflow(){if(!active)return;const done=active.workflow||{};const count=workflowSteps.filter(([id])=>done[id]).length;$("#workflowProgress").textContent=count+" / "+workflowSteps.length+" étapes";$("#workflowBoard").innerHTML=workflowSteps.map(([id,label],i)=>'<button type="button" class="workflow-step '+(done[id]?"done":"")+'" data-workflow="'+id+'"><span class="workflow-number">'+String(i+1).padStart(2,"0")+'</span><span class="workflow-label">'+label+'</span><span class="workflow-state">'+(done[id]?"✓ Terminé":"À faire")+'</span></button>').join("");}
function view(name){$$(".view").forEach(v=>v.classList.remove("active"));$("#"+name).classList.add("active");$$(".nav").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#crumb").textContent=({home:"Vue d’ensemble",projects:"Mes projets",create:"Nouvelle création",detail:"Espace de production"})[name]||name;$("#sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"})}
function start(type){$("#dialog").close();$("#projectForm").reset();$("#type").value=type;$("#productionType").value=type==="audio"?"original-music":type==="image"?"visual-campaign":type==="voice"?"podcast":"film";toggleEpisodeFields();$("#createTitle").textContent="Créer "+({video:"une vidéo",audio:"un projet audio",image:"un visuel",voice:"une narration"}[type]);$("#createDesc").textContent=desc[type];$("#projectForm").reset();$("#type").value=type;view("create");$("#name").focus()}
function openProject(id){stopTimelinePlayback();active=projects.find(p=>p.id===id);if(!active)return;ensureScenes(active);$("#detailName").textContent=active.name;$("#detailMeta").textContent=(labels[active.type]||"PROJET")+" · "+new Date(active.createdAt).toLocaleDateString("fr-FR");$("#detailBrief").textContent=active.brief||desc[active.type];$("#detailProductionMeta").textContent=(productionLabels[active.productionType]||"PROJET CRÉATIF")+(["family-series","educational-series","web-series"].includes(active.productionType)?" · Saison "+(active.seasonNumber||1)+" · Épisode "+(active.episodeNumber||1):"")+(active.targetAudience?" · "+active.targetAudience:"")+(active.learningGoal?" · "+active.learningGoal:"");$("#mediaList").innerHTML="";renderScenes();renderWorkflow();renderSeriesManager();view("detail");renderAssets();refreshTimelineSources();renderTimelineEditor();setTimelineClock(0)}
function renderScenes(){if(!active)return;const scenes=ensureScenes(active);$("#sceneCount").textContent=scenes.length+" scène"+(scenes.length>1?"s":"");$("#sceneList").innerHTML=scenes.length?scenes.map((s,i)=>'<article class="scene-card"><div class="scene-number">SCÈNE '+String(i+1).padStart(2,"0")+'</div><div class="scene-card-main"><h4>'+esc(s.title)+'</h4><small>'+esc(s.place||"Lieu à définir")+' · '+esc(s.shot||"Plan à définir")+' · '+Number(s.duration||0)+' s</small><p>'+esc(s.description||"Description à compléter")+'</p>'+(s.dialogue?'<blockquote>'+esc(s.dialogue)+'</blockquote>':"")+'</div><div class="scene-actions"><button data-scene-edit="'+esc(s.id)+'">Modifier</button><button data-scene-up="'+esc(s.id)+'" '+(i===0?'disabled':"")+' aria-label="Monter la scène">↑</button><button data-scene-down="'+esc(s.id)+'" '+(i===scenes.length-1?'disabled':"")+' aria-label="Descendre la scène">↓</button><button data-scene-delete="'+esc(s.id)+'" class="danger">Supprimer</button></div></article>').join(""):'<div class="scene-empty">Aucune scène. Ajoutez la première pour commencer votre storyboard.</div>';$("#timelineTracks").innerHTML=scenes.length?'<div class="track-label">PISTE VIDÉO · SCÈNES</div><div class="timeline-row">'+scenes.map((s,i)=>'<div class="timeline-clip" style="flex-grow:'+Math.max(1,Number(s.duration)||1)+'" title="'+esc(s.title)+'"><b>'+String(i+1).padStart(2,"0")+' · '+esc(s.title)+'</b><small>'+Number(s.duration||0)+' s</small></div>').join("")+'</div><div class="track-label audio-track">PISTE AUDIO · À CONFIGURER</div><div class="audio-placeholder">Les pistes musicales, voix et effets sonores seront ajoutés dans le module de montage.</div><div class="timeline-total">Durée estimée : '+scenes.reduce((n,s)=>n+Number(s.duration||0),0)+' secondes</div>':'<div class="scene-empty">Les blocs de scènes apparaîtront ici.</div>'}
function resetSceneForm(){ $("#sceneForm").reset();$("#sceneId").value="";$("#sceneFormTitle").textContent="Ajouter une scène";$("#sceneSubmit").textContent="＋ Ajouter la scène";$("#sceneDuration").value=30}
function editScene(id){const s=ensureScenes(active).find(x=>x.id===id);if(!s)return;$("#sceneId").value=s.id;$("#sceneTitle").value=s.title;$("#scenePlace").value=s.place||"";$("#sceneDescription").value=s.description||"";$("#sceneDuration").value=s.duration||30;$("#sceneShot").value=s.shot||"Plan large";$("#sceneDialogue").value=s.dialogue||"";$("#sceneFormTitle").textContent="Modifier la scène";$("#sceneSubmit").textContent="Enregistrer les modifications";$("#sceneTitle").focus()}

$$(".nav").forEach(b=>b.addEventListener("click",()=>{const v=b.dataset.view;if(["video","audio","image","voice"].includes(v))start(v);else if(v==="timeline"){if(active){view("detail");$("#timelineTracks").scrollIntoView({behavior:"smooth",block:"center"})}else{view("projects");toast("Ouvrez un projet pour préparer sa timeline.")}}else view(v)}));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>view(b.dataset.go)));
$$("[data-create]").forEach(b=>b.addEventListener("click",()=>start(b.dataset.create)));
["#newTop","#newHero","#newList","#emptyNew"].forEach(s=>$(s).addEventListener("click",()=>$("#dialog").showModal()));
function toggleEpisodeFields(){$("#episodeFields").hidden=!["family-series","educational-series","web-series"].includes($("#productionType").value)}
$("#productionType").addEventListener("change",toggleEpisodeFields);
$("#projectForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#name").value.trim();if(!name)return;const productionType=$("#productionType").value;const p={id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),name,type:$("#type").value,productionType,seasonNumber:Number($("#seasonNumber").value)||1,episodeNumber:Number($("#episodeNumber").value)||1,targetAudience:$("#targetAudience").value,learningGoal:$("#learningGoal").value.trim(),workflow:{},brief:$("#brief").value.trim(),format:$("#format").value,language:$("#language").value,createdAt:new Date().toISOString()};projects.unshift(p);save();render();$("#projectForm").reset();toast("Espace de projet créé.");openProject(p.id)});
$("#episodeForm").addEventListener("submit",e=>{e.preventDefault();if(!active)return;active.episodes=Array.isArray(active.episodes)?active.episodes:[];const title=$("#episodeTitle").value.trim();if(!title)return;active.episodes.push({id:"ep-"+Date.now()+"-"+Math.random().toString(36).slice(2,6),season:active.seasonNumber||1,title,summary:$("#episodeSummary").value.trim(),objective:$("#episodeObjective").value.trim(),createdAt:new Date().toISOString()});save();$("#episodeForm").reset();renderSeriesManager();toast("Épisode ajouté à la série.")});
$("#episodeList").addEventListener("click",e=>{const b=e.target.closest("[data-episode-delete]");if(!b||!active)return;active.episodes=(active.episodes||[]).filter(ep=>ep.id!==b.dataset.episodeDelete);save();renderSeriesManager();toast("Épisode retiré.")});
$("#workflowBoard").addEventListener("click",e=>{const b=e.target.closest("[data-workflow]");if(!b||!active)return;active.workflow=active.workflow||{};const key=b.dataset.workflow;active.workflow[key]=!active.workflow[key];save();renderWorkflow()});
$("#search").addEventListener("input",render);$("#filter").addEventListener("change",render);
document.addEventListener("click",e=>{const b=e.target.closest("[data-open]");if(b)openProject(b.dataset.open)});
$("#menu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#upload").addEventListener("click",()=>$("#media").click());
$("#media").addEventListener("change",async e=>{const selected=[...e.target.files];e.target.value="";if(!active){toast("Ouvrez un projet avant d’importer des médias.");return}if(!selected.length)return;const button=$("#upload");button.disabled=true;try{let added=0;for(const file of selected){if(!/^(image|video|audio)\//.test(file.type))continue;await storeAsset(active.id,file);added++}await renderAssets();await refreshTimelineSources();await renderTimelineEditor();if(added){toast(added+" média(s) importé(s) et sauvegardé(s) dans ce projet.");$("#mediaList").textContent=added+" média(s) conservé(s) sur cet appareil."}else toast("Aucun fichier image, vidéo ou audio valide n’a été sélectionné.")}catch(error){toast("Import impossible : "+(error?.message||"stockage local indisponible"))}finally{button.disabled=false}});
$$("[data-tool]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.tool;if(k==="media")$("#media").click();else if(k==="script")$("#sceneWorkspace").scrollIntoView({behavior:"smooth",block:"start"});else if(k==="timeline")$("#timelineTracks").scrollIntoView({behavior:"smooth",block:"center"});else toast("Les formats d’export seront configurés lorsque le moteur de rendu sera connecté.")}));
$("#sceneForm").addEventListener("submit",e=>{e.preventDefault();if(!active)return;const scenes=ensureScenes(active),id=$("#sceneId").value;const scene={id:id||("scene-"+Date.now()+"-"+Math.random().toString(36).slice(2,7)),title:$("#sceneTitle").value.trim(),place:$("#scenePlace").value.trim(),description:$("#sceneDescription").value.trim(),duration:Math.max(1,Math.min(3600,Number($("#sceneDuration").value)||30)),shot:$("#sceneShot").value,dialogue:$("#sceneDialogue").value.trim()};if(id){const index=scenes.findIndex(s=>s.id===id);if(index>=0)scenes[index]=scene}else scenes.push(scene);save();renderScenes();refreshTimelineSources();resetSceneForm();toast(id?"Scène mise à jour.":"Scène ajoutée au storyboard.")});
$("#sceneCancel").addEventListener("click",()=>setTimeout(resetSceneForm,0));
document.addEventListener("click",e=>{const edit=e.target.closest("[data-scene-edit]"),del=e.target.closest("[data-scene-delete]"),up=e.target.closest("[data-scene-up]"),down=e.target.closest("[data-scene-down]");if(edit)editScene(edit.dataset.sceneEdit);if(del&&active){active.scenes=ensureScenes(active).filter(s=>s.id!==del.dataset.sceneDelete);save();renderScenes();toast("Scène supprimée.")}if((up||down)&&active){const id=(up||down).dataset.sceneUp||(up||down).dataset.sceneDown;const arr=ensureScenes(active),i=arr.findIndex(s=>s.id===id),j=i+(up?-1:1);if(i>=0&&j>=0&&j<arr.length){[arr[i],arr[j]]=[arr[j],arr[i]];save();renderScenes()}}});

render();
/* Outils créatifs locaux : bibliothèque de médias, musique WAV et narration vocale. */
const assetStoreName="univora-studio-assets";
let musicBlob=null,musicUrl=null;
function dbOpen(){return new Promise((resolve,reject)=>{const req=indexedDB.open(assetStoreName,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains("files"))db.createObjectStore("files",{keyPath:"id"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function storeAsset(projectId,file){const db=await dbOpen();return new Promise((resolve,reject)=>{const tx=db.transaction("files","readwrite");const item={id:projectId+"-"+Date.now()+"-"+Math.random().toString(36).slice(2,8),projectId,name:file.name,type:file.type,size:file.size,blob:file,addedAt:new Date().toISOString()};tx.objectStore("files").put(item);tx.oncomplete=()=>resolve(item);tx.onerror=()=>reject(tx.error)})}
async function listAssets(projectId){const db=await dbOpen();return new Promise((resolve,reject)=>{const req=db.transaction("files","readonly").objectStore("files").getAll();req.onsuccess=()=>resolve(req.result.filter(x=>x.projectId===projectId));req.onerror=()=>reject(req.error)})}
async function removeAsset(id){const db=await dbOpen();return new Promise((resolve,reject)=>{const tx=db.transaction("files","readwrite");tx.objectStore("files").delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
function prettySize(n){return n<1024*1024?Math.max(1,Math.round(n/1024))+" Ko":(n/1024/1024).toFixed(1)+" Mo"}
async function renderAssets(){if(!active)return;const host=$("#assetLibrary");try{const files=await listAssets(active.id);host.innerHTML=files.length?files.map(f=>{const url=URL.createObjectURL(f.blob);let preview="";if(f.type.startsWith("image/"))preview='<img src="'+url+'" alt="'+esc(f.name)+'">';else if(f.type.startsWith("video/"))preview='<video src="'+url+'" controls preload="metadata"></video>';else if(f.type.startsWith("audio/"))preview='<audio src="'+url+'" controls></audio>';else preview='<div class="scene-empty">Aperçu non disponible</div>';return '<article class="asset-card">'+preview+'<strong>'+esc(f.name)+'</strong><small>'+prettySize(f.size)+'</small><button type="button" data-remove-asset="'+esc(f.id)+'">Retirer</button></article>'}).join(""):'<div class="scene-empty">Aucun média importé dans ce projet.</div>'}catch(e){host.innerHTML='<div class="scene-empty">La bibliothèque locale n’est pas disponible sur ce navigateur.</div>'}}
function noteWav(samples,sampleRate){const buffer=new ArrayBuffer(44+samples.length*2),view=new DataView(buffer);const write=(offset,str)=>{for(let i=0;i<str.length;i++)view.setUint8(offset+i,str.charCodeAt(i))};write(0,"RIFF");view.setUint32(4,36+samples.length*2,true);write(8,"WAVE");write(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);write(36,"data");view.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)view.setInt16(44+i*2,Math.max(-1,Math.min(1,samples[i]))*32767,true);return new Blob([buffer],{type:"audio/wav"})}
function composeLocalMusic(){const mood=$("#musicMood").value,bpm=Math.max(55,Math.min(160,Number($("#musicTempo").value)||90)),seconds=Number($("#musicDuration").value)||30,sr=22050,total=sr*seconds,samples=new Float32Array(total);const scales={calm:[261.63,329.63,392,440,392,329.63],hope:[293.66,369.99,440,493.88,440,369.99],tension:[220,233.08,261.63,311.13,293.66,233.08],ambient:[130.81,164.81,196,246.94,196,164.81]};const notes=scales[mood],beat=60/bpm,step=beat/2;for(let start=0,n=0;start<seconds;start+=step,n++){const freq=notes[n%notes.length],dur=Math.min(step*.92,seconds-start),from=Math.floor(start*sr),len=Math.floor(dur*sr);for(let k=0;k<len;k++){const t=k/sr,fade=Math.min(1,t/.025,(dur-t)/.08),v=(Math.sin(2*Math.PI*freq*t)+.28*Math.sin(2*Math.PI*freq*2*t))*.12*Math.max(0,fade);samples[from+k]+=v}}for(let k=0;k<total;k++){const fade=Math.min(1,k/(sr*.3),(total-k)/(sr*.6));samples[k]=Math.tanh(samples[k]*1.4)*Math.max(0,fade)}return noteWav(samples,sr)}
$("#composeMusic").addEventListener("click",()=>{try{musicBlob=composeLocalMusic();if(musicUrl)URL.revokeObjectURL(musicUrl);musicUrl=URL.createObjectURL(musicBlob);$("#musicPlayer").src=musicUrl;$("#musicPlayer").hidden=false;$("#downloadMusic").disabled=false;$("#musicStatus").textContent="Composition générée sur cet appareil. Écoutez-la puis téléchargez le fichier WAV.";toast("Votre ambiance musicale est prête.")}catch(e){$("#musicStatus").textContent="Impossible de générer le son sur cet appareil : "+e.message}});
$("#downloadMusic").addEventListener("click",()=>{if(!musicBlob)return;const a=document.createElement("a");a.href=musicUrl;a.download="univora-composition.wav";a.click()});
function populateVoices(){if(!("speechSynthesis" in window))return;const sel=$("#voiceChoice"),voices=speechSynthesis.getVoices();sel.innerHTML='<option value="">Voix par défaut</option>'+voices.map((v,i)=>'<option value="'+i+'">'+esc(v.name)+" — "+esc(v.lang)+'</option>').join("")}
if("speechSynthesis" in window){populateVoices();speechSynthesis.onvoiceschanged=populateVoices}
$("#speakText").addEventListener("click",()=>{if(!("speechSynthesis" in window)){$("#voiceStatus").textContent="La synthèse vocale n’est pas prise en charge par ce navigateur.";return}const textValue=$("#voiceText").value.trim();if(!textValue){$("#voiceStatus").textContent="Écrivez d’abord un texte à narrer.";return}speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(textValue),voices=speechSynthesis.getVoices(),chosen=$("#voiceChoice").value;utterance.lang="fr-FR";utterance.rate=Number($("#voiceRate").value)||1;if(chosen!==""&&voices[Number(chosen)])utterance.voice=voices[Number(chosen)];utterance.onstart=()=>$("#voiceStatus").textContent="Lecture de la narration en cours.";utterance.onend=()=>$("#voiceStatus").textContent="Narration terminée.";utterance.onerror=()=>$("#voiceStatus").textContent="La lecture vocale a rencontré un problème.";speechSynthesis.speak(utterance)});
$("#stopSpeech").addEventListener("click",()=>{if("speechSynthesis" in window)speechSynthesis.cancel();$("#voiceStatus").textContent="Lecture arrêtée."});
const baseOpenProject=openProject;
openProject=function(id){baseOpenProject(id);renderAssets();refreshTimelineSources();renderTimelineEditor()};
$("#media").addEventListener("change",async e=>{if(!active)return;for(const f of [...e.target.files]){try{await storeAsset(active.id,f)}catch(err){toast("Un média n’a pas pu être enregistré.")}}await renderAssets();e.target.value=""});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-remove-asset]");if(b){await removeAsset(b.dataset.removeAsset);await renderAssets();toast("Média retiré de la bibliothèque.")}});

/* Affiche PNG et export de projet. */
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}
$("#exportProject").addEventListener("click",async()=>{if(!active)return;const files=await listAssets(active.id);const data={application:"UNIVORA Studio",version:1,exportedAt:new Date().toISOString(),project:{...active,assets:files.map(f=>({name:f.name,type:f.type,size:f.size}))}};downloadBlob(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),(active.name||"projet").replace(/[^a-z0-9-_]+/gi,"-").toLowerCase()+".univora.json");toast("Fichier projet exporté.")});
function paintPoster(){const canvas=$("#posterCanvas"),ctx=canvas.getContext("2d"),format=$("#posterFormat").value;canvas.width=format==="square"?1080:format==="landscape"?1600:900;canvas.height=format==="square"?1080:format==="landscape"?900:1350;const palettes={night:["#071426","#163a63","#d4af37"],ocean:["#061b36","#12618a","#a9dff2"],warm:["#1d1110","#713d2a","#e8b56b"]},p=palettes[$("#posterColor").value];const g=ctx.createLinearGradient(0,0,canvas.width,canvas.height);g.addColorStop(0,p[0]);g.addColorStop(.58,p[1]);g.addColorStop(1,"#050b16");ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle=p[2]+"88";ctx.lineWidth=3;ctx.beginPath();ctx.arc(canvas.width*.72,canvas.height*.31,canvas.width*.28,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(canvas.width*.72,canvas.height*.31,canvas.width*.22,0,Math.PI*2);ctx.stroke();ctx.fillStyle=p[2];ctx.font="700 "+Math.round(canvas.width*.027)+"px Arial";ctx.fillText("DORÉXIA UNIVORA™",canvas.width*.08,canvas.height*.1);ctx.fillStyle="#ffffff";ctx.font="800 "+Math.round(canvas.width*.085)+"px Arial";const title=$("#posterTitle").value.trim()||"VOTRE TITRE";const words=title.split(/\s+/);let lines=[],line="";for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>canvas.width*.78&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);let y=canvas.height*.67;for(const row of lines.slice(0,4)){ctx.fillText(row,canvas.width*.08,y);y+=canvas.height*.095}ctx.fillStyle=p[2];ctx.fillRect(canvas.width*.08,y+canvas.height*.018,canvas.width*.2,5);ctx.fillStyle="#dce5f0";ctx.font="500 "+Math.round(canvas.width*.027)+"px Arial";ctx.fillText($("#posterSubtitle").value.trim().slice(0,75),canvas.width*.08,y+canvas.height*.075);ctx.fillStyle="#aabbd0";ctx.font="600 "+Math.round(canvas.width*.018)+"px Arial";ctx.fillText("L’INNOVATION NE S’ARRÊTE JAMAIS",canvas.width*.08,canvas.height*.94)}
$("#renderPoster").addEventListener("click",()=>{paintPoster();toast("Aperçu de l’affiche actualisé.")});

$("#downloadPoster").addEventListener("click",()=>{$("#posterCanvas").toBlob(blob=>{if(blob)downloadBlob(blob,"univora-affiche.png")})});
paintPoster();
// Éditeur multipiste : clips, positions, durées et volumes sont conservés avec le projet.
function ensureTimeline(p){if(!Array.isArray(p.timelineClips))p.timelineClips=[];return p.timelineClips}
async function refreshTimelineSources(){
 if(!active)return;
 const sel=$("#clipSource"),track=$("#clipTrack").value,scenes=ensureScenes(active);
 const files=await listAssets(active.id).catch(()=>[]);
 const allowed=files.filter(f=>track==="video"?(f.type.startsWith("video/")||f.type.startsWith("image/")):f.type.startsWith("audio/"));
 const sceneOptions=track==="video"?scenes.map(s=>'<option value="scene:'+esc(s.id)+'">Scène : '+esc(s.title)+'</option>').join(""):"";
 const assetOptions=allowed.map(a=>'<option value="asset:'+esc(a.id)+'">Média : '+esc(a.name)+'</option>').join("");
 sel.innerHTML='<option value="">Choisir une scène ou un média</option>'+sceneOptions+assetOptions;
}
async function renderTimelineEditor(){
 if(!active)return;
 const clips=ensureTimeline(active),files=await listAssets(active.id).catch(()=>[]);
 const total=Math.max(30,ensureScenes(active).reduce((n,s)=>n+Number(s.duration||0),0),...clips.map(c=>Number(c.start||0)+Number(c.duration||1)));
 const lanes=["video","audio","voice"];
 $("#timelineLanes").innerHTML=lanes.map(track=>{
  const rows=clips.filter(c=>c.track===track).sort((a,b)=>a.start-b.start);
  const blocks=rows.map(c=>'<div class="timeline-block '+track+'" style="left:'+Math.min(99,Math.max(0,Number(c.start)||0)/total*100)+'%;width:'+Math.max(3,Math.min(100,(Number(c.duration)||1)/total*100))+'%" title="'+esc(c.name)+'"><b>'+esc(c.name)+'</b><small>'+Number(c.start||0)+'s · '+Number(c.duration||1)+'s</small></div>').join("");
  return '<div class="timeline-lane"><div class="lane-label">'+({video:"VIDÉO",audio:"MUSIQUE",voice:"VOIX"}[track])+'</div><div class="lane-track" style="min-width:'+Math.max(100,total*5)+'px"><div class="lane-ruler">0 s&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'+Math.round(total/4)+' s&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'+Math.round(total/2)+' s&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'+Math.round(total*.75)+' s&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'+Math.round(total)+' s</div>'+blocks+'</div></div>';
 }).join("");
 $("#timelineClipList").innerHTML=clips.length?clips.map(c=>'<article class="timeline-clip-edit"><div><b>'+esc(c.name)+'</b><small>'+({video:"Piste vidéo",audio:"Piste musique",voice:"Piste voix"}[c.track])+'</small></div><label>Début (s)<input type="number" min="0" max="7200" value="'+Number(c.start||0)+'" data-clip-field="start" data-clip-id="'+esc(c.id)+'"></label><label>Durée (s)<input type="number" min="1" max="7200" value="'+Number(c.duration||1)+'" data-clip-field="duration" data-clip-id="'+esc(c.id)+'"></label><label>Début source (s)<input type="number" min="0" max="7200" value="'+Number(c.trimIn||0)+'" data-clip-field="trimIn" data-clip-id="'+esc(c.id)+'"></label><label>Volume (%)<input type="number" min="0" max="200" value="'+Number(c.volume??100)+'" data-clip-field="volume" data-clip-id="'+esc(c.id)+'"></label>'+(c.track==="video"?'<label>Titre à l’écran<input type="text" maxlength="90" value="'+esc(c.title||"")+'" placeholder="Titre de la scène" data-clip-field="title" data-clip-id="'+esc(c.id)+'"></label><label>Sous-titre<input type="text" maxlength="160" value="'+esc(c.subtitle||"")+'" placeholder="Texte complémentaire" data-clip-field="subtitle" data-clip-id="'+esc(c.id)+'"></label><label>Sous-titres synchronisés<textarea rows="3" maxlength="1600" placeholder="00:02|Bonjour !&#10;00:05|Bienvenue dans notre histoire." data-clip-field="captions" data-clip-id="'+esc(c.id)+'">'+esc(c.captions||"")+'</textarea></label><label>Filtre visuel<select data-clip-field="visualFilter" data-clip-id="'+esc(c.id)+'"><option value="original" '+((c.visualFilter||"original")==="original"?"selected":"")+'>Original</option><option value="cinematic" '+(c.visualFilter==="cinematic"?"selected":"")+'>Cinématique</option><option value="noir" '+(c.visualFilter==="noir"?"selected":"")+'>Noir & blanc</option><option value="sepia" '+(c.visualFilter==="sepia"?"selected":"")+'>Sépia</option><option value="vivid" '+(c.visualFilter==="vivid"?"selected":"")+'>Couleurs vives</option><option value="cool" '+(c.visualFilter==="cool"?"selected":"")+'>Tons froids</option></select></label><label>Luminosité (%)<input type="number" min="50" max="150" value="'+Number(c.brightness??100)+'" data-clip-field="brightness" data-clip-id="'+esc(c.id)+'"></label><label>Contraste (%)<input type="number" min="50" max="150" value="'+Number(c.contrast??100)+'" data-clip-field="contrast" data-clip-id="'+esc(c.id)+'"></label><label>Zoom (%)<input type="number" min="100" max="160" value="'+Number(c.zoom??100)+'" data-clip-field="zoom" data-clip-id="'+esc(c.id)+'"></label><label>Transition<select data-clip-field="transition" data-clip-id="'+esc(c.id)+'"><option value="none" '+(c.transition!=="fade"?"selected":"")+'>Aucune</option><option value="fade" '+(c.transition==="fade"?"selected":"")+'>Fondu d’entrée et de sortie</option></select></label>':"")+'<div class="clip-actions">'+(c.assetId?'<button type="button" data-preview-clip="'+esc(c.id)+'">▶ Aperçu</button>':"")+'<button type="button" class="danger" data-delete-clip="'+esc(c.id)+'">Retirer</button></div></article>').join(""):'<div class="scene-empty">Aucun clip dans la timeline. Choisissez une source ci-dessus.</div>';
}

let timelineRun={playing:false,raf:0,anchor:0,base:0,nodes:new Map(),urls:new Map(),videoClip:null};
function timelineLength(){const clips=active?ensureTimeline(active):[];return Math.max(30,ensureScenes(active||{}).reduce((n,s)=>n+Number(s.duration||0),0),...clips.map(c=>Number(c.start||0)+Number(c.duration||1)))}
function fmtTime(t){const n=Math.max(0,Math.floor(t||0));return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
function setTimelineClock(t){const max=timelineLength();$("#timelineSeek").max=max;$("#timelineSeek").value=Math.min(max,t);$("#timelineClock").textContent=fmtTime(t)+" / "+fmtTime(max)}
function stopTimelinePlayback(){
 timelineRun.playing=false;
 if(timelineRun.raf)cancelAnimationFrame(timelineRun.raf);
 timelineRun.raf=0;
 for(const node of timelineRun.nodes.values()){node.pause();node.removeAttribute("src");node.load()}
 for(const url of timelineRun.urls.values())URL.revokeObjectURL(url);
 timelineRun.nodes.clear();timelineRun.urls.clear();timelineRun.videoClip=null;
 $("#timelinePreview").innerHTML="<span>La lecture synchronisée des pistes apparaîtra ici.</span>";delete $("#timelinePreview").dataset.activeClip;
 $("#timelinePlay").textContent="▶ Lire la séquence";
}
async function prepareTimelineNodes(){
 stopTimelinePlayback();
 if(!active)return;
 const clips=ensureTimeline(active),files=await listAssets(active.id).catch(()=>[]);
 for(const clip of clips){
  if(!clip.assetId)continue;
  const file=files.find(x=>x.id===clip.assetId);
  if(!file)continue;
  const url=URL.createObjectURL(file.blob);
  timelineRun.urls.set(clip.id,url);
  if(clip.track==="video"&&file.type.startsWith("video/")){
   const node=document.createElement("video");node.preload="auto";node.playsInline=true;node.src=url;timelineRun.nodes.set(clip.id,node);
  }else if((clip.track==="audio"||clip.track==="voice")&&file.type.startsWith("audio/")){
   const node=new Audio(url);node.preload="auto";timelineRun.nodes.set(clip.id,node);
  }
 }
}
function syncTimelineFrame(){
 if(!timelineRun.playing||!active)return;
 const t=timelineRun.base+(performance.now()-timelineRun.anchor)/1000,clips=ensureTimeline(active);
 setTimelineClock(t);
 let selectedVideo=null;
 for(const clip of clips.filter(c=>c.track==="video"&&c.assetId&&timelineRun.nodes.has(c.id))){
  const node=timelineRun.nodes.get(clip.id),local=t-Number(clip.start||0);
  if(local>=0&&local<Number(clip.duration||1)){
   selectedVideo=clip;
   const wanted=Number(clip.trimIn||0)+local;
   if(node.paused||Math.abs(node.currentTime-wanted)>.65){try{node.currentTime=wanted}catch(e){}}
   node.volume=Math.min(1,Math.max(0,Number(clip.volume??100)/100));
   if(node.paused&&node.dataset.blocked!=="1")node.play().catch(()=>{node.dataset.blocked="1";toast("Le navigateur a bloqué la lecture d’un média.")});
   if(timelineRun.videoClip!==clip.id){
    const host=$("#timelinePreview");host.innerHTML="";node.controls=false;node.style.maxWidth="100%";node.style.maxHeight="280px";host.appendChild(node);timelineRun.videoClip=clip.id;host.dataset.activeClip=clip.id;
   }
  }else if(!node.paused)node.pause();
 }
 if(!selectedVideo){
  if(timelineRun.videoClip){const old=timelineRun.nodes.get(timelineRun.videoClip);if(old)old.pause();timelineRun.videoClip=null}
  const imageClip=clips.find(c=>c.track==="video"&&c.assetId&&t>=Number(c.start||0)&&t<Number(c.start||0)+Number(c.duration||1)&&!timelineRun.nodes.has(c.id));
  const host=$("#timelinePreview");
  if(imageClip&&timelineRun.urls.has(imageClip.id)){
   if(host.dataset.activeClip!==imageClip.id){host.innerHTML='<img alt="'+esc(imageClip.name)+'" src="'+timelineRun.urls.get(imageClip.id)+'">';host.dataset.activeClip=imageClip.id}
  }else if(host.dataset.activeClip){host.innerHTML="<span>Aucune image ou vidéo sur cette position.</span>";delete host.dataset.activeClip}
 }
 for(const clip of clips.filter(c=>c.track==="audio"||c.track==="voice")){
  const node=timelineRun.nodes.get(clip.id);if(!node)continue;
  const local=t-Number(clip.start||0),inside=local>=0&&local<Number(clip.duration||1);
  if(inside){
   const wanted=Number(clip.trimIn||0)+local;
   if(node.paused||Math.abs(node.currentTime-wanted)>.8){try{node.currentTime=wanted}catch(e){}}
   node.volume=Math.min(1,Math.max(0,Number(clip.volume??100)/100));
   if(node.paused&&node.dataset.blocked!=="1")node.play().catch(()=>{node.dataset.blocked="1";toast("Le navigateur a bloqué la lecture d’un média audio.")});
  }else if(!node.paused)node.pause();
 }
 if(t>=timelineLength()){stopTimelinePlayback();setTimelineClock(timelineLength());return}
 timelineRun.raf=requestAnimationFrame(syncTimelineFrame);
}
async function playTimeline(){
 if(!active){toast("Ouvrez un projet avant de lancer la lecture.");return}
 const start=Math.max(0,Number($("#timelineSeek").value)||0);
 await prepareTimelineNodes();
 timelineRun.base=start;timelineRun.anchor=performance.now();timelineRun.playing=true;
 $("#timelinePlay").textContent="Ⅱ Lecture en cours";setTimelineClock(start);
 timelineRun.raf=requestAnimationFrame(syncTimelineFrame);
}
$("#timelinePlay").addEventListener("click",playTimeline);

/* Rendu vidéo local : canvas + MediaRecorder, sans service distant. */
let renderBusy=false;
function renderTextCard(ctx,canvas,title,subtitle,second){
 const g=ctx.createLinearGradient(0,0,canvas.width,canvas.height);g.addColorStop(0,"#0b192c");g.addColorStop(.58,"#163a63");g.addColorStop(1,"#050b16");ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.strokeStyle="#d4af3766";ctx.lineWidth=4;ctx.beginPath();ctx.arc(canvas.width*.78,canvas.height*.3,canvas.height*.2,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle="#d4af37";ctx.font="700 25px Arial";ctx.fillText("DORÉXIA UNIVORA™",64,76);
 ctx.fillStyle="#fff";ctx.font="700 46px Arial";const words=String(title||"UNIVORA STUDIO").split(/\s+/);let line="",y=canvas.height*.57;
 for(const word of words){const next=line?line+" "+word:word;if(ctx.measureText(next).width>canvas.width-128&&line){ctx.fillText(line,64,y);y+=58;line=word}else line=next}
 if(line)ctx.fillText(line,64,y);
 ctx.fillStyle="#d9e3ef";ctx.font="24px Arial";const detail=String(subtitle||"").slice(0,110);ctx.fillText(detail,64,Math.min(canvas.height-75,y+65));
 ctx.fillStyle="#d4af37";ctx.font="18px Arial";ctx.fillText(fmtTime(second),canvas.width-130,canvas.height-35);
}
function drawClipMedia(ctx,canvas,node,clip){
 const width=node instanceof HTMLVideoElement?node.videoWidth:node.naturalWidth;
 const height=node instanceof HTMLVideoElement?node.videoHeight:node.naturalHeight;
 if(!width||!height)return;
 const presets={original:"none",cinematic:"contrast(1.12) saturate(1.12) sepia(.12)",noir:"grayscale(1) contrast(1.12)",sepia:"sepia(.85) contrast(1.05)",vivid:"saturate(1.55) contrast(1.08)",cool:"saturate(1.08) hue-rotate(12deg) brightness(1.03)"};
 const brightness=Math.max(50,Math.min(150,Number(clip?.brightness??100)))/100;
 const contrast=Math.max(50,Math.min(150,Number(clip?.contrast??100)))/100;
 const zoom=Math.max(100,Math.min(160,Number(clip?.zoom??100)))/100;
 const base=Math.min(canvas.width/width,canvas.height/height),w=width*base*zoom,h=height*base*zoom;
 ctx.save();ctx.beginPath();ctx.rect(0,0,canvas.width,canvas.height);ctx.clip();
 ctx.filter=(presets[clip?.visualFilter]||"none")+" brightness("+brightness+") contrast("+contrast+")";
 ctx.drawImage(node,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
 ctx.restore();
}
function drawClipFade(ctx,canvas,clip,t){
 if(!clip||clip.transition!=="fade")return;
 const elapsed=t-Number(clip.start||0),remaining=Number(clip.duration||1)-elapsed;
 const opacity=1-Math.min(1,Math.max(0,elapsed/.8),Math.max(0,remaining/.8));
 if(opacity<=0)return;
 ctx.save();ctx.globalAlpha=opacity;ctx.fillStyle="#000";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();
}
function drawTimedCaptions(ctx,canvas,clip,t){
 if(!clip||!clip.captions)return;
 const local=t-Number(clip.start||0),lines=String(clip.captions).split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
 const cues=lines.map(line=>{
  const match=line.match(/^(\d{1,2}):([0-5]\d)\s*\|\s*(.+)$/)||line.match(/^(\d+(?:\.\d+)?)\s*\|\s*(.+)$/);
  if(!match)return null;
  const seconds=match.length===4?Number(match[1])*60+Number(match[2]):Number(match[1]);
  const text=match.length===4?match[3]:match[2];
  return Number.isFinite(seconds)?{time:seconds,text}:null;
 }).filter(Boolean).sort((a,b)=>a.time-b.time);
 const index=cues.findIndex((cue,i)=>local>=cue.time&&local<(cues[i+1]?.time??cue.time+4));
 if(index<0)return;
 const words=cues[index].text.split(/\s+/),wrapped=[];let line="";
 ctx.font="600 28px Arial";
 for(const word of words){const next=line?line+" "+word:word;if(ctx.measureText(next).width>canvas.width-180&&line){wrapped.push(line);line=word}else line=next}
 if(line)wrapped.push(line);
 const shown=wrapped.slice(0,2),lineHeight=38,padX=30,padY=18,width=Math.min(canvas.width-80,Math.max(...shown.map(x=>ctx.measureText(x).width))+padX*2),height=shown.length*lineHeight+padY*2,x=(canvas.width-width)/2,y=canvas.height-52-height;
 ctx.save();ctx.fillStyle="rgba(3,10,18,.82)";ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,width,height,12);else ctx.rect(x,y,width,height);ctx.fill();
 ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";shown.forEach((line,i)=>ctx.fillText(line,canvas.width/2,y+padY+lineHeight*(i+.5),canvas.width-120));ctx.restore();
}
function drawClipTitles(ctx,canvas,clip,t){
 if(!clip)return;
 const elapsed=t-Number(clip.start||0),remaining=Number(clip.duration||1)-elapsed;
 const fade=clip.transition==="fade"?Math.min(1,Math.max(0,elapsed/.8),Math.max(0,remaining/.8)):1;
 ctx.save();ctx.globalAlpha=fade;
 const title=String(clip.title||"").trim(),subtitle=String(clip.subtitle||"").trim();
 if(title||subtitle){const base=canvas.height-86;ctx.fillStyle="rgba(4,12,22,.62)";ctx.fillRect(0,canvas.height-164,canvas.width,164);
 ctx.textAlign="left";ctx.shadowColor="#000";ctx.shadowBlur=8;ctx.fillStyle="#fff";
 if(title){ctx.font="700 38px Arial";ctx.fillText(title.slice(0,90),58,base)}
 if(subtitle){ctx.font="24px Arial";ctx.fillStyle="#e6d9ad";ctx.fillText(subtitle.slice(0,160),60,title?base+43:base+4)} }
 ctx.restore();
}
async function exportTimelineVideo(){
 if(!active||renderBusy)return;
 const status=$("#timelineRenderStatus"),button=$("#timelineRender");
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){status.textContent="Ce navigateur ne prend pas en charge le rendu vidéo local (MediaRecorder/canvas). Essayez un navigateur récent sur ordinateur.";return}
 const clips=ensureTimeline(active),files=await listAssets(active.id).catch(()=>[]);
 if(!clips.length){status.textContent="Ajoutez au moins un clip à la timeline avant de générer la vidéo.";return}
 const duration=timelineLength(),canvas=document.createElement("canvas");canvas.width=1280;canvas.height=720;
 const ctx=canvas.getContext("2d");if(!ctx){status.textContent="Impossible d'initialiser le rendu graphique.";return}
 const stream=canvas.captureStream(30),audioContext=window.AudioContext?new AudioContext():null,audioDestination=audioContext?audioContext.createMediaStreamDestination():null;
 if(audioDestination)audioDestination.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
 const media=new Map(),urls=[],sources=[],gains=[];
 try{
  for(const clip of clips){
   if(!clip.assetId)continue;
   const file=files.find(f=>f.id===clip.assetId);if(!file)continue;
   const url=URL.createObjectURL(file.blob);urls.push(url);
   let node;
   if(clip.track==="video"&&file.type.startsWith("video/")){node=document.createElement("video");node.muted=false;node.playsInline=true;node.preload="auto";node.src=url}
   else if(file.type.startsWith("image/")){node=new Image();node.src=url}
   else if((clip.track==="audio"||clip.track==="voice")&&file.type.startsWith("audio/")){node=new Audio(url);node.preload="auto"}
   if(!node)continue;
   media.set(clip.id,{node,file,clip});
   if(audioContext&&audioDestination&&node instanceof HTMLMediaElement&&(clip.track==="video"||clip.track==="audio"||clip.track==="voice")){
    const source=audioContext.createMediaElementSource(node),gain=audioContext.createGain();source.connect(gain);gain.connect(audioDestination);sources.push(source);gains.push({gain,clip});
   }
  }
  await Promise.all([...media.values()].map(({node})=>new Promise(resolve=>{if(node instanceof HTMLImageElement){if(node.complete)resolve();else{node.onload=resolve;node.onerror=resolve}}else{node.addEventListener("loadedmetadata",resolve,{once:true});node.addEventListener("error",resolve,{once:true});node.load?.()}})));
  const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
  if(!mime)throw new Error("Aucun format WebM pris en charge par MediaRecorder sur cet appareil.");
  const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5000000}),chunks=[];
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  const finished=new Promise((resolve,reject)=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:mime}));recorder.onerror=()=>reject(new Error("Le navigateur a interrompu l'enregistrement."))});
  if(audioContext&&audioContext.state==="suspended")await audioContext.resume();
  const started=performance.now();let lastStatus=0;
  recorder.start(500);renderBusy=true;button.disabled=true;button.textContent="Rendu en cours…";status.textContent="Rendu en cours : 0% — gardez cette page ouverte.";
  const draw=async()=>{
   const elapsed=(performance.now()-started)/1000,t=Math.min(duration,elapsed);
   const activeVideo=clips.filter(c=>c.track==="video"&&t>=Number(c.start||0)&&t<Number(c.start||0)+Number(c.duration||1)).sort((a,b)=>a.start-b.start).at(-1);
   const activeImage=activeVideo&&media.get(activeVideo.id),activeNode=activeImage?.node;
   if(activeNode instanceof HTMLVideoElement){
    const wanted=Number(activeVideo.trimIn||0)+t-Number(activeVideo.start||0);
    if(Math.abs(activeNode.currentTime-wanted)>.35){try{activeNode.currentTime=wanted}catch(e){}}
    if(activeNode.paused)try{await activeNode.play()}catch(e){}
    ctx.fillStyle="#050b16";ctx.fillRect(0,0,canvas.width,canvas.height);
    if(activeNode.readyState>=2)drawClipMedia(ctx,canvas,activeNode,activeVideo);
   }else if(activeNode instanceof HTMLImageElement&&activeNode.complete&&activeNode.naturalWidth){
    ctx.fillStyle="#050b16";ctx.fillRect(0,0,canvas.width,canvas.height);drawClipMedia(ctx,canvas,activeNode,activeVideo);
   }else{
    const scene=activeVideo?.sourceKind==="scene"?ensureScenes(active).find(s=>s.id===activeVideo.sourceId):null;
    renderTextCard(ctx,canvas,scene?.title||activeVideo?.name||active.name,scene?.description||active.brief,t);
   }
   if(activeVideo)drawClipTitles(ctx,canvas,activeVideo,t);
   if(activeVideo)drawTimedCaptions(ctx,canvas,activeVideo,t);
   if(activeVideo)drawClipFade(ctx,canvas,activeVideo,t);
   for(const {clip,node} of [...media.values()].filter(x=>x.clip.track==="audio"||x.clip.track==="voice")){
    const local=t-Number(clip.start||0),inside=local>=0&&local<Number(clip.duration||1);
    if(inside){const wanted=Number(clip.trimIn||0)+local;if(Math.abs(node.currentTime-wanted)>.45){try{node.currentTime=wanted}catch(e){}}node.volume=1;if(node.paused)try{await node.play()}catch(e){}}
    else if(!node.paused)node.pause();
   }
   gains.forEach(({gain,clip})=>{const inside=t>=Number(clip.start||0)&&t<Number(clip.start||0)+Number(clip.duration||1);gain.gain.value=inside?Math.max(0,Math.min(2,Number(clip.volume??100)/100)):0});
   if(performance.now()-lastStatus>700){status.textContent="Rendu en cours : "+Math.min(100,Math.round(t/duration*100))+"% — ne quittez pas cette page.";lastStatus=performance.now()}
   if(t<duration)requestAnimationFrame(()=>{draw().catch(err=>{recorder.stop();status.textContent="Erreur de rendu : "+err.message})});else recorder.stop();
  };
  await draw();
  const blob=await finished;
  if(!blob.size)throw new Error("Le fichier vidéo généré est vide.");
  downloadBlob(blob,(active.name||"univora-video").replace(/[^a-z0-9-_]+/gi,"-").toLowerCase()+".webm");
  status.textContent="Vidéo WebM générée et téléchargée ("+(blob.size/1024/1024).toFixed(1)+" Mo). La qualité dépend de l'appareil et du navigateur.";
 }catch(err){status.textContent="Rendu impossible : "+err.message}
 finally{renderBusy=false;button.disabled=false;button.textContent="✦ Générer la vidéo";for(const {node} of media.values()){try{node.pause();node.removeAttribute("src");node.load?.()}catch(e){}}urls.forEach(URL.revokeObjectURL);if(audioContext)await audioContext.close().catch(()=>{});stream.getTracks().forEach(t=>t.stop())}
}
$("#timelineRender").addEventListener("click",exportTimelineVideo);

$("#timelineStop").addEventListener("click",()=>{stopTimelinePlayback();setTimelineClock(0)});
$("#timelineSeek").addEventListener("input",e=>{
 const value=Number(e.target.value)||0;setTimelineClock(value);
 if(timelineRun.playing){timelineRun.base=value;timelineRun.anchor=performance.now()}
});

$("#clipTrack").addEventListener("change",refreshTimelineSources);
$("#timelineClipForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!active)return;
 const value=$("#clipSource").value;if(!value){toast("Choisissez une source avant d’ajouter le clip.");return}
 const [kind,id]=value.split(":",2);let name="",assetId=null;
 if(kind==="scene"){const scene=ensureScenes(active).find(s=>s.id===id);if(!scene)return;name=scene.title}
 else{const file=(await listAssets(active.id)).find(a=>a.id===id);if(!file)return;name=file.name;assetId=file.id}
 ensureTimeline(active).push({id:"clip-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),track:$("#clipTrack").value,sourceKind:kind,sourceId:id,assetId,name,start:Math.max(0,Number($("#clipStart").value)||0),duration:Math.max(1,Number($("#clipDuration").value)||15),trimIn:Math.max(0,Number($("#clipTrimIn").value)||0),volume:Math.max(0,Math.min(200,Number($("#clipVolume").value)||0))});
 save();await renderTimelineEditor();setTimelineClock(0);toast("Clip ajouté à la timeline.");
});
$("#timelineClipList").addEventListener("change",e=>{
 const field=e.target.dataset.clipField,id=e.target.dataset.clipId;if(!field||!active)return;
 const clip=ensureTimeline(active).find(c=>c.id===id);if(!clip)return;
 if(["title","subtitle","captions"].includes(field)){clip[field]=e.target.value.slice(0,field==="title"?90:field==="subtitle"?160:1600)}
 else if(field==="visualFilter"){clip.visualFilter=["original","cinematic","noir","sepia","vivid","cool"].includes(e.target.value)?e.target.value:"original"}
 else if(field==="transition"){clip.transition=e.target.value==="fade"?"fade":"none"}
 else{const limits={start:[0,7200],duration:[1,7200],trimIn:[0,7200],volume:[0,200],brightness:[50,150],contrast:[50,150],zoom:[100,160]},[min,max]=limits[field];clip[field]=Math.max(min,Math.min(max,Number(e.target.value)||0))}
 save();renderTimelineEditor();
});
document.addEventListener("click",async e=>{
 const del=e.target.closest("[data-delete-clip]"),preview=e.target.closest("[data-preview-clip]");
 if(del&&active){stopTimelinePlayback();active.timelineClips=ensureTimeline(active).filter(c=>c.id!==del.dataset.deleteClip);save();await renderTimelineEditor();setTimelineClock(0);toast("Clip retiré de la timeline.")}
 if(preview&&active){
  const clip=ensureTimeline(active).find(c=>c.id===preview.dataset.previewClip);if(!clip||!clip.assetId)return;
  const file=(await listAssets(active.id)).find(a=>a.id===clip.assetId);if(!file)return;
  const host=$("#timelinePreview"),url=URL.createObjectURL(file.blob);
  host.innerHTML=file.type.startsWith("video/")?'<video controls src="'+url+'"></video>':file.type.startsWith("audio/")?'<audio controls src="'+url+'"></audio>':file.type.startsWith("image/")?'<img alt="'+esc(file.name)+'" src="'+url+'">':'<span>Aperçu non disponible.</span>';
 }
});

refreshTimelineSources();
renderTimelineEditor();
})();
