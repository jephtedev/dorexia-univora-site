"use client";
import {useMemo, useState} from "react";

function number(value:string){return value.trim()===""?NaN:Number(value)}
function fmt(value:number, unit:string){return Number.isFinite(value)?value.toLocaleString("fr-FR",{maximumFractionDigits:3})+" "+unit:"—"}

export default function PracticalTools(){
  const [voltage,setVoltage]=useState("12");
  const [resistance,setResistance]=useState("6");
  const [r1,setR1]=useState("100");
  const [r2,setR2]=useState("220");
  const [r3,setR3]=useState("330");
  const [lineVoltage,setLineVoltage]=useState("12");
  const [lineCurrent,setLineCurrent]=useState("5");
  const [lineLength,setLineLength]=useState("5");
  const [section,setSection]=useState("2.5");
  const [watts,setWatts]=useState("100");
  const [hours,setHours]=useState("5");
  const [days,setDays]=useState("30");
  const [tariff,setTariff]=useState("0.20");
  const [ip,setIp]=useState("192.168.1.10");
  const [prefix,setPrefix]=useState("24");
  const [jsonText,setJsonText]=useState('{"nom":"DORÉXIAUNIVORA","actif":true}');
  const [jsonResult,setJsonResult]=useState("");
  const [jsonError,setJsonError]=useState("");
  const [urlText,setUrlText]=useState("https://exemple.com/recherche?q=réseau informatique");
  const [urlResult,setUrlResult]=useState("");
  const [urlError,setUrlError]=useState("");

  const ohm=useMemo(()=>{
    const u=number(voltage), r=number(resistance);
    if(!Number.isFinite(u)||!Number.isFinite(r)||u<0||r<=0)return null;
    const i=u/r;
    return {current:i,power:u*i};
  },[voltage,resistance]);

  const resistorNetwork=useMemo(()=>{
    const values=[r1,r2,r3].map(number);
    if(!values.every(v=>Number.isFinite(v)&&v>0))return null;
    const series=values.reduce((sum,v)=>sum+v,0);
    const parallel=1/values.reduce((sum,v)=>sum+1/v,0);
    return {series,parallel};
  },[r1,r2,r3]);

  const voltageDrop=useMemo(()=>{
    const u=number(lineVoltage),i=number(lineCurrent),l=number(lineLength),s=number(section);
    if(![u,i,l,s].every(Number.isFinite)||u<=0||i<0||l<0||s<=0)return null;
    const drop=(2*0.0175*l*i)/s;
    return {drop,percent:(drop/u)*100,received:u-drop};
  },[lineVoltage,lineCurrent,lineLength,section]);

  const energy=useMemo(()=>{
    const p=number(watts),h=number(hours),d=number(days),t=number(tariff);
    if(![p,h,d,t].every(Number.isFinite)||p<0||h<0||d<0||t<0||h>24)return null;
    const kwh=p*h*d/1000;
    return {daily:p*h/1000,total:kwh,cost:kwh*t};
  },[watts,hours,days,tariff]);

  const subnet=useMemo(()=>{
    const parts=ip.trim().split("."), octets=parts.map(Number), p=number(prefix);
    if(parts.length!==4||!parts.every(part=>/^\d{1,3}$/.test(part))||!octets.every(n=>Number.isInteger(n)&&n>=0&&n<=255)||!Number.isInteger(p)||p<0||p>32)return null;
    const address=octets.reduce((acc,n)=>((acc<<8)|n)>>>0,0);
    const mask=p===0?0:(0xffffffff<<(32-p))>>>0;
    const network=(address&mask)>>>0;
    const broadcast=(network|(~mask>>>0))>>>0;
    const toIp=(n:number)=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255].join(".");
    const usable=p===32?1:p===31?2:Math.max(0,2**(32-p)-2);
    const first=p>=31?network:network+1;
    const last=p>=31?broadcast:broadcast-1;
    return {mask:toIp(mask),network:toIp(network),broadcast:toIp(broadcast),first:toIp(first),last:toIp(last),usable};
  },[ip,prefix]);

  const formatJson=()=>{try{setJsonResult(JSON.stringify(JSON.parse(jsonText),null,2));setJsonError("")}catch(error){setJsonResult("");setJsonError(error instanceof Error?error.message:"JSON invalide")}};
  const encodeUrl=()=>{try{setUrlResult(encodeURIComponent(urlText));setUrlError("")}catch{setUrlResult("");setUrlError("Impossible d’encoder ce texte.")}};
  const decodeUrl=()=>{try{setUrlResult(decodeURIComponent(urlText));setUrlError("")}catch{setUrlResult("");setUrlError("Encodage URL invalide : vérifiez les caractères % et les séquences.")}};

  return <div className="section">
    <div className="section-heading"><div className="eyebrow">Outils pratiques</div><h2>Calculer, comprendre, vérifier</h2><p>Des calculateurs simples pour apprendre et préparer vos travaux. Les résultats sont indicatifs : vérifiez toujours les caractéristiques réelles des équipements et les règles de sécurité.</p></div>
    <div className="tool-grid">
      <article id="ohm" className="card">
        <span className="pill">Électricité · Loi d’Ohm</span><h3>Tension, résistance et courant</h3>
        <p>Saisissez la tension et la résistance pour calculer le courant et la puissance électrique.</p>
        <label htmlFor="du-voltage">Tension (volts, V)</label><input id="du-voltage" className="field" type="number" min="0" step="any" value={voltage} onChange={e=>setVoltage(e.target.value)}/>
        <label htmlFor="du-resistance">Résistance (ohms, Ω)</label><input id="du-resistance" className="field" type="number" min="0.000001" step="any" value={resistance} onChange={e=>setResistance(e.target.value)}/>
        {ohm?<div className="result" aria-live="polite"><strong>Résultats</strong><br/>Courant : {fmt(ohm.current,"A")}<br/>Puissance : {fmt(ohm.power,"W")}<br/><small>Formules : I = U ÷ R ; P = U × I.</small></div>:<p className="form-note" role="alert">Entrez une tension positive ou nulle et une résistance strictement supérieure à zéro.</p>}
      </article>
      <article id="resistor-network" className="card">
        <span className="pill">Électricité · Associations de résistances</span><h3>Résistances en série et en parallèle</h3>
        <p>Comparez la résistance équivalente de trois résistances identiques dans les deux configurations.</p>
        <label htmlFor="du-r1">Résistance R1 (Ω)</label><input id="du-r1" className="field" type="number" min="0.001" step="any" value={r1} onChange={e=>setR1(e.target.value)}/>
        <label htmlFor="du-r2">Résistance R2 (Ω)</label><input id="du-r2" className="field" type="number" min="0.001" step="any" value={r2} onChange={e=>setR2(e.target.value)}/>
        <label htmlFor="du-r3">Résistance R3 (Ω)</label><input id="du-r3" className="field" type="number" min="0.001" step="any" value={r3} onChange={e=>setR3(e.target.value)}/>
        {resistorNetwork?<div className="result" aria-live="polite"><strong>Résistances équivalentes</strong><br/>Montage en série : {fmt(resistorNetwork.series,"Ω")}<br/>Montage en parallèle : {fmt(resistorNetwork.parallel,"Ω")}<br/><small>Série : Rₑ = R1 + R2 + R3. Parallèle : 1/Rₑ = 1/R1 + 1/R2 + 1/R3.</small></div>:<p className="form-note" role="alert">Saisissez trois résistances strictement supérieures à zéro.</p>}
      </article>
      <article id="voltage-drop" className="card">
        <span className="pill">Électricité · Chute de tension DC</span><h3>Estimer une chute de tension</h3>
        <p>Estimation pour une liaison cuivre à courant continu, avec deux conducteurs (aller-retour). Résistivité indicative du cuivre : 0,0175 Ω·mm²/m à 20 °C.</p>
        <label htmlFor="du-line-voltage">Tension de départ (V)</label><input id="du-line-voltage" className="field" type="number" min="0.001" step="any" value={lineVoltage} onChange={e=>setLineVoltage(e.target.value)}/>
        <label htmlFor="du-line-current">Courant (A)</label><input id="du-line-current" className="field" type="number" min="0" step="any" value={lineCurrent} onChange={e=>setLineCurrent(e.target.value)}/>
        <label htmlFor="du-line-length">Longueur aller simple (m)</label><input id="du-line-length" className="field" type="number" min="0" step="any" value={lineLength} onChange={e=>setLineLength(e.target.value)}/>
        <label htmlFor="du-section">Section du conducteur (mm²)</label><input id="du-section" className="field" type="number" min="0.001" step="any" value={section} onChange={e=>setSection(e.target.value)}/>
        {voltageDrop?<div className="result" aria-live="polite"><strong>Estimation</strong><br/>Chute de tension : {fmt(voltageDrop.drop,"V")}<br/>Chute relative : {fmt(voltageDrop.percent,"%")}<br/>Tension estimée à l’arrivée : {fmt(voltageDrop.received,"V")}<br/><small>Formule simplifiée : ΔU = 2 × ρ × L × I ÷ S.</small></div>:<p className="form-note" role="alert">Entrez une tension positive, un courant et une longueur non négatifs, ainsi qu’une section supérieure à zéro.</p>}
        <p className="notice">Cette estimation ne vérifie ni l’intensité admissible, ni l’échauffement, ni les protections, ni les normes locales. Elle ne remplace pas le dimensionnement par un professionnel qualifié.</p>
      </article>
      <article id="energy" className="card">
        <span className="pill">Énergie · Consommation</span><h3>Estimer une consommation</h3>
        <p>Estimez l’énergie consommée par un appareil et son coût selon votre tarif.</p>
        <label htmlFor="du-watts">Puissance de l’appareil (W)</label><input id="du-watts" className="field" type="number" min="0" step="any" value={watts} onChange={e=>setWatts(e.target.value)}/>
        <label htmlFor="du-hours">Utilisation par jour (heures, max. 24)</label><input id="du-hours" className="field" type="number" min="0" max="24" step="any" value={hours} onChange={e=>setHours(e.target.value)}/>
        <label htmlFor="du-days">Nombre de jours</label><input id="du-days" className="field" type="number" min="0" step="1" value={days} onChange={e=>setDays(e.target.value)}/>
        <label htmlFor="du-tariff">Tarif (unité monétaire / kWh)</label><input id="du-tariff" className="field" type="number" min="0" step="any" value={tariff} onChange={e=>setTariff(e.target.value)}/>
        {energy?<div className="result" aria-live="polite"><strong>Estimation</strong><br/>Par jour : {fmt(energy.daily,"kWh")}<br/>Sur la période : {fmt(energy.total,"kWh")}<br/>Coût estimé : {fmt(energy.cost,"")}<br/><small>Énergie = puissance (kW) × durée (h). Le coût réel dépend du tarif appliqué.</small></div>:<p className="form-note" role="alert">Vérifiez les valeurs : elles doivent être positives et la durée quotidienne ne peut dépasser 24 heures.</p>}
      </article>
      <article id="ipv4" className="card">
        <span className="pill">Réseaux · IPv4</span><h3>Analyser un sous-réseau</h3>
        <p>Entrez une adresse IPv4 et son préfixe CIDR pour obtenir les principales informations du sous-réseau.</p>
        <label htmlFor="du-ip">Adresse IPv4</label><input id="du-ip" className="field" inputMode="decimal" value={ip} onChange={e=>setIp(e.target.value)} placeholder="192.168.1.10"/>
        <label htmlFor="du-prefix">Préfixe CIDR (0 à 32)</label><input id="du-prefix" className="field" type="number" min="0" max="32" step="1" value={prefix} onChange={e=>setPrefix(e.target.value)}/>
        {subnet?<div className="result" aria-live="polite"><strong>Résultats IPv4</strong><br/>Masque : {subnet.mask}<br/>Adresse réseau : {subnet.network}<br/>Adresse de diffusion : {subnet.broadcast}<br/>Première adresse utilisable : {subnet.first}<br/>Dernière adresse utilisable : {subnet.last}<br/>Nombre d’adresses utilisables : {subnet.usable.toLocaleString("fr-FR")}<br/><small>Les préfixes /31 et /32 suivent leurs règles particulières.</small></div>:<p className="form-note" role="alert">Adresse invalide : saisissez quatre octets entre 0 et 255 et un préfixe entier de 0 à 32.</p>}
      </article>
      <article id="json" className="card">
        <span className="pill">Développement · JSON</span><h3>Formater et valider du JSON</h3>
        <p>Collez un objet JSON pour vérifier sa syntaxe et obtenir une version lisible. Le traitement reste dans votre navigateur.</p>
        <label htmlFor="du-json-input">Contenu JSON</label><textarea id="du-json-input" className="field" rows={7} spellCheck={false} value={jsonText} onChange={e=>{setJsonText(e.target.value);setJsonError("");setJsonResult("")}}/>
        <button type="button" className="btn btn-dark" onClick={formatJson}>Valider et formater</button>
        {jsonError?<p className="form-note" role="alert">JSON invalide : {jsonError}</p>:null}
        {jsonResult?<div className="result" aria-live="polite"><strong>JSON valide et formaté</strong><pre className="tool-output">{jsonResult}</pre><button type="button" className="btn btn-light" onClick={()=>navigator.clipboard?.writeText(jsonResult)}>Copier le résultat</button></div>:null}
      </article>
      <article id="url" className="card">
        <span className="pill">Développement · URL</span><h3>Encoder ou décoder une URL</h3>
        <p>Convertissez du texte pour l’utiliser dans un paramètre d’URL, ou décodez une valeur encodée.</p>
        <label htmlFor="du-url-input">Texte ou valeur encodée</label><textarea id="du-url-input" className="field" rows={4} value={urlText} onChange={e=>{setUrlText(e.target.value);setUrlError("");setUrlResult("")}}/>
        <div className="actions"><button type="button" className="btn btn-dark" onClick={encodeUrl}>Encoder</button><button type="button" className="btn btn-light" onClick={decodeUrl}>Décoder</button></div>
        {urlError?<p className="form-note" role="alert">{urlError}</p>:null}
        {urlResult?<div className="result" aria-live="polite"><strong>Résultat</strong><pre className="tool-output">{urlResult}</pre><button type="button" className="btn btn-light" onClick={()=>navigator.clipboard?.writeText(urlResult)}>Copier le résultat</button></div>:null}
      </article>
    </div>
  </div>;
}
