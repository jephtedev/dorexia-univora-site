import type { Metadata } from "next";
export const metadata: Metadata = { title: "UNIVORA Studio", description: "Atelier de création audiovisuelle DORÉXIA UNIVORA." };
export default function StudioPage(){return <section style={{width:"100%",padding:"0 0 24px"}}><iframe title="UNIVORA Studio" src="/studio-app/index.html" style={{display:"block",width:"100%",height:"calc(100vh - 190px)",minHeight:"900px",border:0,background:"#091523"}} allow="autoplay; clipboard-read; clipboard-write" /></section>}
