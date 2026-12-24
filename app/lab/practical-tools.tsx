"use client";
import {useMemo, useState} from "react";

function number(value:string){return value.trim()===""?NaN:Number(value)}
function fmt(value:number, unit:string){return Number.isFinite(value)?value.toLocaleString("fr-FR",{maximumFractionDigits:3})+" "+unit:"—"}

export default function PracticalTools(){
  const [voltage,setVoltage]=useState("12");
  const [resistance,setResistance]=useState("6");
  const [watts,setWatts]=useState("100");
  const [hours,setHours]=useState("5");
  const [days,setDays]=useState("30");
  const [tariff,setTariff]=useState("0.20");

  const ohm=useMemo(()=>{
    const u=number(voltage), r=number(resistance);
    if(!Number.isFinite(u)||!Number.isFinite(r)||u<0||r<=0)return null;
    const i=u/r;
    return {current:i,power:u*i};
  },[voltage,resistance]);

  const energy=useMemo(()=>{
    const p=number(watts),h=number(hours),d=number(days),t=number(tariff);
    if(![p,h,d,t].every(Number.isFinite)||p<0||h<0||d<0||t<0||h>24)return null;
    const kwh=p*h*d/1000;
    return {daily:p*h/1000,total:kwh,cost:kwh*t};
  },[watts,hours,days,tariff]);

  return <div className="section">
    <div className="section-heading"><div className="eyebrow">Outils pratiques</div><h2>Calculer, comprendre, vérifier</h2><p>Des calculateurs simples pour apprendre et préparer vos travaux. Les résultats sont indicatifs : vérifiez toujours les caractéristiques réelles des équipements et les règles de sécurité.</p></div>
    <div className="tool-grid">
      <article className="card">
        <span className="pill">Électricité · Loi d’Ohm</span><h3>Tension, résistance et courant</h3>
        <p>Saisissez la tension et la résistance pour calculer le courant et la puissance électrique.</p>
        <label htmlFor="du-voltage">Tension (volts, V)</label><input id="du-voltage" className="field" type="number" min="0" step="any" value={voltage} onChange={e=>setVoltage(e.target.value)}/>
        <label htmlFor="du-resistance">Résistance (ohms, Ω)</label><input id="du-resistance" className="field" type="number" min="0.000001" step="any" value={resistance} onChange={e=>setResistance(e.target.value)}/>
        {ohm?<div className="result" aria-live="polite"><strong>Résultats</strong><br/>Courant : {fmt(ohm.current,"A")}<br/>Puissance : {fmt(ohm.power,"W")}<br/><small>Formules : I = U ÷ R ; P = U × I.</small></div>:<p className="form-note" role="alert">Entrez une tension positive ou nulle et une résistance strictement supérieure à zéro.</p>}
      </article>
      <article className="card">
        <span className="pill">Énergie · Consommation</span><h3>Estimer une consommation</h3>
        <p>Estimez l’énergie consommée par un appareil et son coût selon votre tarif.</p>
        <label htmlFor="du-watts">Puissance de l’appareil (W)</label><input id="du-watts" className="field" type="number" min="0" step="any" value={watts} onChange={e=>setWatts(e.target.value)}/>
        <label htmlFor="du-hours">Utilisation par jour (heures, max. 24)</label><input id="du-hours" className="field" type="number" min="0" max="24" step="any" value={hours} onChange={e=>setHours(e.target.value)}/>
        <label htmlFor="du-days">Nombre de jours</label><input id="du-days" className="field" type="number" min="0" step="1" value={days} onChange={e=>setDays(e.target.value)}/>
        <label htmlFor="du-tariff">Tarif (unité monétaire / kWh)</label><input id="du-tariff" className="field" type="number" min="0" step="any" value={tariff} onChange={e=>setTariff(e.target.value)}/>
        {energy?<div className="result" aria-live="polite"><strong>Estimation</strong><br/>Par jour : {fmt(energy.daily,"kWh")}<br/>Sur la période : {fmt(energy.total,"kWh")}<br/>Coût estimé : {fmt(energy.cost,"")}<br/><small>Énergie = puissance (kW) × durée (h). Le coût réel dépend du tarif appliqué.</small></div>:<p className="form-note" role="alert">Vérifiez les valeurs : elles doivent être positives et la durée quotidienne ne peut dépasser 24 heures.</p>}
      </article>
    </div>
  </div>;
}
