"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {Repeat,Headphones,Play} from "lucide-react";
import {cueAt,type AudioCue} from "../lib/learning";
import {recitationRange,formatAudioTime} from "../lib/recitation-range";
import {safeHttps} from "../lib/books";
import css from "./ReadingStudio.module.css";
type Segment={start:number;end:number;remaining:number};
export default function RecitationPlayer({url,cues,passageId,passageIds,onPassage}:{url:string;cues:AudioCue[];passageId:string;passageIds:string[];onPassage:(id:string)=>void}){
 const ref=useRef<HTMLAudioElement>(null),segment=useRef<Segment|null>(null),attempt=useRef(0);
 const [sync,setSync]=useState(true),[speed,setSpeed]=useState(1),[error,setError]=useState(""),[repeatCount,setRepeatCount]=useState(3),[remaining,setRemaining]=useState(0),[rangeOpen,setRangeOpen]=useState(false),[first,setFirst]=useState(0),[last,setLast]=useState(0),[time,setTime]=useState(0),[duration,setDuration]=useState(0);
 const cue=cues.find(c=>c.verse_id===passageId),src=safeHttps(url),range=recitationRange(cues,passageIds,first,last);
 const stop=useCallback(()=>{attempt.current++;segment.current=null;setRemaining(0);},[]);
 function fail(){stop();ref.current?.pause();setError("Lecture impossible. Vérifie le lien audio et la connexion.");}
 function invalidTiming(a:HTMLAudioElement){const s=segment.current;return !!s&&Number.isFinite(a.duration)&&s.end>a.duration+.05;}
 function rejectTiming(){stop();ref.current?.pause();setError("Le minutage dépasse la durée de l’enregistrement.");}
 function play(a:HTMLAudioElement){const token=++attempt.current;void a.play().catch(()=>{if(token===attempt.current)fail();});}
 function start(start:number,end:number,count:number){const a=ref.current;if(!a||segment.current)return;setError("");segment.current={start,end,remaining:count};
  if(invalidTiming(a)){rejectTiming();return;}setRemaining(count);
  try{a.currentTime=start;play(a);}catch{fail();}
 }
 function finish(a:HTMLAudioElement){const s=segment.current;if(!s)return;s.remaining--;if(s.remaining<=0){stop();a.pause();a.currentTime=Number.isFinite(a.duration)?Math.min(s.end,a.duration):s.end;}else{setRemaining(s.remaining);a.currentTime=s.start;if(a.paused)play(a);}}
 function update(){const a=ref.current;if(!a)return;setTime(a.currentTime);const s=segment.current;if(s&&a.currentTime>=s.end&&!a.seeking&&!a.paused){finish(a);return;}if(!a.paused&&!a.seeking&&sync){const c=cueAt(cues,a.currentTime);if(c&&c.verse_id!==passageId)onPassage(c.verse_id);}}
 useEffect(()=>{if(ref.current)ref.current.playbackRate=speed;},[speed]);
 // Pause other players, including the global audio mini-player, when this recitation begins.
 useEffect(()=>{const audio=ref.current;if(!audio)return;const other=(e:Event)=>{if(e.target instanceof HTMLMediaElement&&e.target!==audio){if(segment.current)stop();if(!audio.paused)audio.pause();}};document.addEventListener("play",other,true);return()=>document.removeEventListener("play",other,true);},[stop]);
 if(!src)return null;
 return <div className={css.audioPanel}><div className={css.top}><h3><Headphones size={19}/> Récitation</h3><label>Vitesse<select value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{[.5,.75,1,1.25,1.5].map(v=><option key={v} value={v}>{v}×</option>)}</select></label></div>
 <audio ref={ref} controls preload="none" src={src} onPlay={()=>{document.querySelectorAll("audio").forEach(a=>{if(a!==ref.current&&!a.paused)a.pause();});}} onTimeUpdate={update} onLoadedMetadata={()=>{const a=ref.current;if(a){setDuration(a.duration);if(invalidTiming(a))rejectTiming();}}} onEnded={()=>{if(segment.current&&ref.current?.ended){if(invalidTiming(ref.current)||ref.current.currentTime<segment.current.end-.05)rejectTiming();else finish(ref.current);}}} onSeeking={()=>{const a=ref.current,s=segment.current;if(a&&s&&(a.currentTime<s.start-.1||a.currentTime>s.end+.1))stop();}} onError={fail}/>
 <p className={css.privacy}>{formatAudioTime(time)} / {formatAudioTime(duration||NaN)} {remaining>0&&" · "+remaining+" répétition(s) restante(s)"}</p>
 {cues.length>0?<><div className={css.group}><button aria-pressed={sync} onClick={()=>setSync(!sync)}>Suivre les vers</button><button disabled={!cue||remaining>0} onClick={()=>cue&&start(cue.start,cue.end,1)}><Play size={16}/> Écouter ce vers</button><label>Répétitions<select disabled={remaining>0} value={repeatCount} onChange={e=>setRepeatCount(+e.target.value)}>{[2,3,5,10].map(n=><option key={n} value={n}>{n} fois</option>)}</select></label><button disabled={!cue||remaining>0} onClick={()=>cue&&start(cue.start,cue.end,repeatCount)}><Repeat size={16}/> Répéter ce vers</button><button aria-expanded={rangeOpen} onClick={()=>{if(!rangeOpen){const i=Math.max(0,passageIds.indexOf(passageId));setFirst(i);setLast(i);}setRangeOpen(!rangeOpen);}}>Répéter une série</button>{remaining>0&&<button onClick={()=>{stop();ref.current?.pause();}}>Arrêter la répétition</button>}</div>
 {rangeOpen&&<div className={css.rangePanel}><h4>Série de passages</h4><div className={css.rangeFields}><label>Du passage<select disabled={remaining>0} value={first} onChange={e=>{const n=+e.target.value;setFirst(n);setLast(v=>Math.max(v,n));}}>{passageIds.map((id,i)=><option key={id} value={i}>{i+1}</option>)}</select></label><label>Au passage<select disabled={remaining>0} value={last} onChange={e=>setLast(+e.target.value)}>{passageIds.map((id,i)=>i>=first?<option key={id} value={i}>{i+1}</option>:null)}</select></label></div><p className={css.privacy}>{range?formatAudioTime(range.start)+" – "+formatAudioTime(range.end):"Chaque passage de la série doit disposer d’un minutage."}</p><button className={css.mainBtn} disabled={!range||remaining>0} onClick={()=>range&&start(range.start,range.end,repeatCount)}><Repeat size={16}/> Répéter la série {repeatCount} fois</button></div>}
 <p className={css.privacy}>{cues.length} passage(s) minuté(s). {!cue?"Ce passage n’a pas encore de minutage.":""} La récitation ne marque pas les passages comme lus.</p></>:<p className={css.privacy}>Enregistrement complet · aucun minutage de vers disponible.</p>}{error&&<p role="alert" className={css.status}>{error}</p>}</div>;
}
