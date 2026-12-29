"use client";
import {useRef,useState} from "react";
import {safeHttps} from "../lib/books";
import {validCues,type AudioCue} from "../lib/learning";
import type {CorpusVerse} from "../lib/editorial";
import styles from "./AdminConsole.module.css";
export default function AudioCueEditor({verses,cues,url,editable,onChange,onUrl}:{verses:CorpusVerse[];cues:AudioCue[];url:string;editable:boolean;onChange:(c:AudioCue[])=>void;onUrl:(u:string)=>void}){
 const [index,setIndex]=useState(0),[time,setTime]=useState(0);
 const audio=useRef<HTMLAudioElement>(null);
 const v=verses[index],cue=cues.find(c=>c.verse_id===v?.id);
 function update(field:"start"|"end",value:number){if(!v||!editable)return;const next=[...cues.filter(c=>c.verse_id!==v.id),{verse_id:v.id,start:cue?.start??0,end:cue?.end??0,[field]:value}].sort((a,b)=>verses.findIndex(v=>v.id===a.verse_id)-verses.findIndex(v=>v.id===b.verse_id));onChange(next);}
 const valid=Boolean(validCues(cues,verses.map(v=>v.id)))&&(!cues.length||!!safeHttps(url));
 return <details className={styles.panel}><summary>Synchronisation de la récitation · {cues.length}/{verses.length} vers minutés</summary><p>Renseigne une adresse audio directe et autorisée, puis les instants de début et de fin en secondes. Les repères doivent suivre l’ordre des vers, sans chevauchement. Modifier l’adresse audio efface les minutages de cette fiche pour éviter une synchronisation erronée.</p><label>URL de la récitation HTTPS<input disabled={!editable} maxLength={2000} value={url} onChange={e=>onUrl(e.target.value)}/></label>{safeHttps(url)&&<><audio ref={audio} controls preload="none" src={safeHttps(url)} onTimeUpdate={()=>setTime(audio.current?.currentTime||0)} style={{maxWidth:"100%"}}/><p>Temps actuel : {time.toFixed(2)} s</p></>}
 <label>Vers à synchroniser<select value={index} onChange={e=>setIndex(+e.target.value)}>{verses.map((v,i)=><option key={v.id} value={i}>Vers {i+1}{cues.some(c=>c.verse_id===v.id)?" · minuté":""}</option>)}</select></label>
 {v&&<><p lang="ar" dir="rtl" style={{fontSize:23}}>{v.arabic}</p><div className={styles.filters}><label>Début (secondes)<input disabled={!editable} type="number" min={0} max={86400} step="0.01" value={cue?.start??""} onChange={e=>update("start",Number(e.target.value))}/></label><label>Fin (secondes)<input disabled={!editable} type="number" min={0} max={86400} step="0.01" value={cue?.end??""} onChange={e=>update("end",Number(e.target.value))}/></label></div>{editable&&<div className={styles.actions}><button className={styles.secondary} disabled={!safeHttps(url)} onClick={()=>update("start",Math.round(time*100)/100)}>Capturer le début</button><button className={styles.secondary} disabled={!safeHttps(url)} onClick={()=>update("end",Math.round(time*100)/100)}>Capturer la fin</button><button className={styles.secondary} disabled={!cue} onClick={()=>onChange(cues.filter(c=>c.verse_id!==v.id))}>Retirer le minutage</button></div>}</>}
 {!valid&&<p role="alert" className={styles.error}>Repères incomplets, superposés ou lien audio non valide. Corrige-les avant d’enregistrer.</p>}</details>;
}
