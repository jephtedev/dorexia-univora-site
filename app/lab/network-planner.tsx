"use client";

import {useMemo, useState} from "react";

type Segment = {id:number; name:string; hosts:string};
type Allocation = {id:number; name:string; hosts:number; network:string; prefix:number; mask:string; first:string; last:string; broadcast:string; capacity:number; blockSize:number};

const ipv4ToBigInt = (value:string):bigint|null => {
  const parts=value.trim().split(".");
  if(parts.length!==4 || !parts.every(p=>/^\d{1,3}$/.test(p))) return null;
  const nums=parts.map(Number);
  if(nums.some(n=>!Number.isInteger(n)||n<0||n>255)) return null;
  return nums.reduce((acc,n)=>(acc<<8n)|BigInt(n),0n);
};
const toIPv4 = (value:bigint) => [24n,16n,8n,0n].map(shift=>Number((value>>shift)&255n)).join(".");
const maskFor = (prefix:number) => prefix===0?0n:((0xffffffffn << BigInt(32-prefix)) & 0xffffffffn);
const nextPowerOfTwo = (value:number) => 2**Math.ceil(Math.log2(value));

export default function NetworkPlanner(){
  const [base,setBase]=useState("192.168.10.0/24");
  const [segments,setSegments]=useState<Segment[]>([
    {id:1,name:"Administration",hosts:"20"},
    {id:2,name:"Personnel",hosts:"50"},
    {id:3,name:"Invités",hosts:"10"}
  ]);
  const [nextId,setNextId]=useState(4);
  const [copied,setCopied]=useState(false);

  const result=useMemo(()=>{
    const match=base.trim().match(/^([^/]+)\/(\d{1,2})$/);
    if(!match) return {error:"Format attendu : 192.168.10.0/24."} as const;
    const address=ipv4ToBigInt(match[1]);
    const parentPrefix=Number(match[2]);
    if(address===null || !Number.isInteger(parentPrefix) || parentPrefix<16 || parentPrefix>30)
      return {error:"Utilisez une adresse IPv4 valide et un préfixe parent compris entre /16 et /30."} as const;
    const parentMask=maskFor(parentPrefix);
    const parentNetwork=address & parentMask;
    const parentBroadcast=parentNetwork | (0xffffffffn ^ parentMask);
    const parentSize=2**(32-parentPrefix);
    const parentEnd=parentNetwork+BigInt(parentSize);
    const normalized=segments.map(s=>({id:s.id,name:s.name.trim(),hosts:Number(s.hosts)}));
    if(normalized.length===0) return {error:"Ajoutez au moins un VLAN à planifier."} as const;
    if(normalized.some(s=>!s.name || !Number.isInteger(s.hosts) || s.hosts<2 || s.hosts>65534))
      return {error:"Chaque VLAN doit avoir un nom et un besoin entier compris entre 2 et 65 534 hôtes."} as const;
    const duplicate=normalized.some((s,i)=>normalized.findIndex(x=>x.name.toLocaleLowerCase()===s.name.toLocaleLowerCase())!==i);
    if(duplicate) return {error:"Chaque VLAN doit avoir un nom différent."} as const;
    const ordered=[...normalized].sort((a,b)=>b.hosts-a.hosts);
    let cursor=parentNetwork;
    const allocations:Allocation[]=[];
    for(const segment of ordered){
      const blockSize=nextPowerOfTwo(segment.hosts+2);
      const prefix=32-Math.log2(blockSize);
      if(prefix<parentPrefix) return {error:"Le réseau parent est trop petit pour les besoins déclarés."} as const;
      const aligned=((cursor+BigInt(blockSize-1)) / BigInt(blockSize))*BigInt(blockSize);
      const end=aligned+BigInt(blockSize);
      if(aligned<parentNetwork || end>parentEnd)
        return {error:"Capacité insuffisante : les VLAN demandés dépassent le réseau parent. Choisissez un réseau plus grand ou réduisez les besoins."} as const;
      const broadcast=end-1n;
      const mask=maskFor(prefix);
      allocations.push({
        id:segment.id,name:segment.name,hosts:segment.hosts,network:toIPv4(aligned),prefix,
        mask:toIPv4(mask),first:toIPv4(aligned+1n),last:toIPv4(broadcast-1n),
        broadcast:toIPv4(broadcast),capacity:blockSize-2,blockSize
      });
      cursor=end;
    }
    return {parent:toIPv4(parentNetwork)+"/"+parentPrefix,parentBroadcast:toIPv4(parentBroadcast),parentSize,allocations,used:Number(cursor-parentNetwork),remaining:Number(parentEnd-cursor)} as const;
  },[base,segments]);

  const updateSegment=(id:number,key:"name"|"hosts",value:string)=>{
    setSegments(current=>current.map(s=>s.id===id?{...s,[key]:value}:s));
  };
  const addSegment=()=>{
    setSegments(current=>[...current,{id:nextId,name:"Nouveau VLAN",hosts:"10"}]);
    setNextId(value=>value+1);
  };
  const report=useMemo(()=>{
    if ("error" in result || !result.allocations) return "";
    return [
      "DORÉXIAUNIVORA — PLAN IPv4 / VLAN",
      "Réseau parent : "+result.parent,
      "Diffusion parent : "+result.parentBroadcast,
      "",
      ...result.allocations.map((a,i)=>[
        (i+1)+". "+a.name+" — "+a.hosts+" hôtes demandés",
        "VLAN : "+a.network+"/"+a.prefix,
        "Masque : "+a.mask,
        "Plage : "+a.first+" à "+a.last,
        "Diffusion : "+a.broadcast,
        "Capacité utilisable : "+a.capacity+" hôtes"
      ].join("\n")),
      "",
      "Adresses du bloc parent encore non allouées : "+result.remaining,
      "Plan indicatif : vérifier les équipements, passerelles, réservations DHCP et règles de sécurité avant mise en service."
    ].join("\n");
  },[result]);

  return <section className="section" id="network-planner">
    <div className="section-heading">
      <div className="eyebrow">Réseaux · Conception avancée</div>
      <h2>Planificateur IPv4 et VLAN</h2>
      <p>Répartissez un réseau parent en sous-réseaux adaptés aux besoins de chaque service. L’allocation VLSM réserve d’abord les segments les plus exigeants.</p>
    </div>
    <div className="card">
      <label htmlFor="univora-parent">Réseau parent (CIDR)</label>
      <input id="univora-parent" className="field" value={base} onChange={e=>setBase(e.target.value)} placeholder="192.168.10.0/24" spellCheck={false}/>
      <p className="form-note">Pour cette première version, le planificateur accepte les réseaux privés ou publics IPv4 avec un préfixe parent de /16 à /30. Il ne scanne aucun réseau et n’applique aucune configuration aux équipements.</p>
      <div className="divider-space"/>
      <div className="section-heading"><h3>Besoins par VLAN</h3><p>Indiquez un nom distinct et le nombre d’hôtes à prévoir pour chaque segment.</p></div>
      <div className="tool-grid">
        {segments.map((segment,index)=><article className="card" key={segment.id}>
          <span className="pill">Segment {index+1}</span>
          <label htmlFor={"vlan-name-"+segment.id}>Nom du VLAN</label>
          <input id={"vlan-name-"+segment.id} className="field" value={segment.name} onChange={e=>updateSegment(segment.id,"name",e.target.value)}/>
          <label htmlFor={"vlan-hosts-"+segment.id}>Hôtes nécessaires</label>
          <input id={"vlan-hosts-"+segment.id} className="field" type="number" min="2" max="65534" step="1" value={segment.hosts} onChange={e=>updateSegment(segment.id,"hosts",e.target.value)}/>
          <button type="button" className="btn btn-light" onClick={()=>setSegments(current=>current.filter(s=>s.id!==segment.id))} disabled={segments.length===1}>Retirer ce VLAN</button>
        </article>)}
      </div>
      <div className="actions"><button type="button" className="btn btn-dark" onClick={addSegment}>Ajouter un VLAN</button></div>
      {"error" in result?<p className="notice" role="alert">{result.error}</p>:<>
        <div className="result" aria-live="polite">
          <strong>Plan d’adressage calculé</strong><br/>
          Réseau parent : {result.parent}<br/>
          Adresse de diffusion parent : {result.parentBroadcast}<br/>
          Bloc total : {result.parentSize.toLocaleString("fr-FR")} adresses<br/>
          Espace restant après allocation : {result.remaining.toLocaleString("fr-FR")} adresses
        </div>
        <div className="tool-grid">
          {(result.allocations ?? []).map(a=><article className="card" key={a.id}>
            <span className="pill">VLAN · {a.name}</span>
            <h3>{a.network}/{a.prefix}</h3>
            <p>Masque : <strong>{a.mask}</strong></p>
            <p>Plage utilisable : <strong>{a.first} – {a.last}</strong></p>
            <p>Broadcast : {a.broadcast}</p>
            <p>Capacité : {a.capacity} hôtes · Besoin : {a.hosts}</p>
          </article>)}
        </div>
        <div className="actions">
          <button type="button" className="btn btn-dark" onClick={()=>{navigator.clipboard?.writeText(report);setCopied(true);}}>Copier le plan</button>
          <button type="button" className="btn btn-light" onClick={()=>{
            const blob=new Blob([report],{type:"text/plain;charset=utf-8"});
            const url=URL.createObjectURL(blob);
            const a=document.createElement("a");a.href=url;a.download="plan-ipv4-vlan.txt";a.click();URL.revokeObjectURL(url);
          }}>Télécharger le plan .txt</button>
        </div>
        {copied?<p className="form-note" role="status">Commande de copie envoyée au presse-papiers.</p>:null}
      </>}
      <p className="notice">Le plan est une proposition d’adressage. Il ne configure ni routeurs, ni commutateurs, ni DHCP. Avant déploiement, faites valider les passerelles, réservations, besoins de croissance, ACL, routage inter-VLAN et contraintes de sécurité.</p>
    </div>
  </section>;
}
