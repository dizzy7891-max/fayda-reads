"use client";
import {useEffect,useState} from "react";
import {PopularList} from "./HomeDiscovery";
import type {PopularRow} from "../lib/discovery-v10";
import Link from "./SmartLink";
import css from "./AdminConsole.module.css";
export default function PopularPage(){
 const [rows,setRows]=useState<PopularRow[]>([]),[status,setStatus]=useState("Chargement…");
 useEffect(()=>{let live=true;void(async()=>{try{const {getSupabase}=await import("../lib/supabase");const r=await getSupabase().rpc("fayda_popular_v10",{admin_only:false}).limit(50);if(!live)return;if(r.error)throw Error();setRows(r.data||[]);setStatus(r.data?.length?"":"Pas encore assez de lectures pour établir un classement.");}catch{if(live)setStatus("Classement indisponible pour le moment.");}})();return()=>{live=false};},[]);
 return <main className={css.root}><header className={css.header}><Link href="/" className={css.brand}><span className="fayda-mark"/>FaydaReads</Link><Link href="/bibliotheque-patrimoine">Patrimoine</Link></header><h1>Les plus lus</h1><p>Patrimoine publié · 30 derniers jours. Une lecture volontaire par compte, texte et jour ; seuls les textes lus par au moins trois comptes sont affichés.</p>{status?<p role="status">{status}</p>:<PopularList rows={rows}/>}</main>;
}
