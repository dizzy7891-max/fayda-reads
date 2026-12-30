"use client";
import {useEffect,useRef,useState} from "react";
import {Repeat,Headphones,Play} from "lucide-react";
import {cueAt,type AudioCue} from "../lib/learning";
import {safeHttps} from "../lib/books";
import css from "./ReadingStudio.module.css";
export default function RecitationPlayer({url,cues,passageId,onPassage}:{url:string;cues:AudioCue[];passageId:string;onPassage:(id:string)=>void}){
 const ref=useRef<HTMLAudioElement>(null),[sync,setSync]=useState(true),[loop,setLoop]=useState(false),[speed,setSpeed]=useState(1),[error,setError]=useState(""),[repeatCount,setRepeatCount]=useState(3),[remaining,setRemaining]=useState(0);
 const remainingRef=useRef(0);
 const cue=cues.find(c=>c.verse_id===passageId),src=safeHttps(url);
 function start(repeat:boolean){if(!cue||!ref.current)return;const a=ref.current;setLoop(repeat);remainingRef.current=repeat?repeatCount:0;setRemaining(remainingRef.current);setError("");a.currentTime=cue.start;void a.play().catch(()=>{setLoop(false);setError("Lecture impossible. Vérifie le lien audio et la connexion.");});}
 function finishRepeat(a:HTMLAudioElement){if(!cue)return;remainingRef.current=Math.max(0,remainingRef.current-1);setRemaining(remainingRef.current);if(remainingRef.current===0){a.pause();setLoop(false);}else{a.currentTime=cue.start;if(a.paused)void a.play().catch(()=>{setLoop(false);setError("Lecture impossible.");});}}
 function update(){const a=ref.current;if(!a)return;if(loop&&cue){if(a.currentTime>=cue.end)finishRepeat(a);else if(a.currentTime<cue.start-0.25)a.currentTime=cue.start;return;}if(a.paused||!sync)return;const c=cueAt(cues,a.currentTime);if(c&&c.verse_id!==passageId)onPassage(c.verse_id);}
 useEffect(()=>{if(ref.current)ref.current.playbackRate=speed;},[speed]);
 // The loop is tied to the currently selected passage; changing selection invalidates it.
 useEffect(()=>{const timer=setTimeout(()=>{setLoop(false);},0);return()=>clearTimeout(timer);},[passageId]);
 if(!src)return null;
 return <div className={css.audioPanel}><div className={css.top}><h3><Headphones size={19}/> Récitation</h3><label>Vitesse<select value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{[.75,1,1.25,1.5].map(v=><option key={v} value={v}>{v}×</option>)}</select></label></div><audio ref={ref} controls preload="none" src={src} onTimeUpdate={update} onEnded={()=>{if(loop&&cue&&ref.current)finishRepeat(ref.current);}} onError={()=>{setLoop(false);setError("Enregistrement indisponible.");}}/>
 {cues.length>0?<><div className={css.group}><button aria-pressed={sync} onClick={()=>setSync(!sync)}>Suivre les vers</button><button disabled={!cue} onClick={()=>start(false)}><Play size={16}/> Écouter ce vers</button><label>Répétitions<select disabled={loop} value={repeatCount} onChange={e=>setRepeatCount(+e.target.value)}>{[2,3,5,10].map(n=><option key={n} value={n}>{n} fois</option>)}</select></label><button disabled={!cue} aria-pressed={loop} onClick={()=>loop?setLoop(false):start(true)}><Repeat size={16}/> {loop?"Arrêter ("+remaining+" restant)":"Répéter ce vers"}</button></div><p className={css.privacy}>{cues.length} passage(s) minuté(s). {!cue?"Ce passage n’a pas encore de minutage.":""}</p></>:<p className={css.privacy}>Enregistrement complet · aucun minutage de vers disponible.</p>}{error&&<p role="alert" className={css.status}>{error}</p>}</div>;
}
