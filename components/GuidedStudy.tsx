"use client";
import {useEffect,useRef,useState} from "react";
import {GraduationCap, Check, ArrowRight} from "lucide-react";
import type {reviewItems} from "../lib/review-center";
import type {StudyPlan} from "../lib/study-plan";
import {targetFor,studyHint,studyLanguage,type StudyTarget} from "../lib/study-session";
import {fetchPublicEditorial,fetchPublicCommunity,fetchPublicHeritage} from "../lib/public-reading";
import {memoryKey,memoryTitlesKey,rateMemory,type MemoryMap} from "../lib/learning";
import {type ReadingBook,readLocal,writeLocal} from "../lib/reading";
import Link from "./SmartLink";
import css from "./NextStage.module.css";
type Item=ReturnType<typeof reviewItems>[number];
export default function GuidedStudy({items,focus,onExit,onRated}:{items:Item[];focus:StudyPlan["focus"];onExit:()=>void;onRated:()=>void}){
 const [index,setIndex]=useState(0),[target,setTarget]=useState<StudyTarget|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[hint,setHint]=useState(false),[revealed,setRevealed]=useState(false),[answer,setAnswer]=useState(""),[label,setLabel]=useState(""),[unverified,setUnverified]=useState(false),[results,setResults]=useState<("remembered"|"again"|"skipped")[]>([]),[attempt,setAttempt]=useState(0);
 const item=items[index],lastAdvanced=useRef(-1),books=useRef(new Map<string,ReadingBook>());
 useEffect(()=>{if(!item)return;let live=true;const t=setTimeout(()=>{setLoading(true);setTarget(null);setError("");setHint(false);setRevealed(false);setAnswer("");setLabel("");setUnverified(false);
  const pos=item.book.indexOf(":"),kind=item.book.slice(0,pos),id=item.book.slice(pos+1);
  const fetcher=kind==="editorial"?fetchPublicEditorial:kind==="community"?fetchPublicCommunity:kind==="heritage"?fetchPublicHeritage:null;
  void (async()=>{try{if(!fetcher)throw Error();const book=books.current.get(item.book)||await fetcher(id);if(book.id===item.book&&live)books.current.set(item.book,book);const p=book.passages.find(p=>p.id===item.passage);if(!p||book.id!==item.book)throw Error();const chosen=targetFor(p,focus);if(!chosen)throw Error();if(live){setTarget(chosen);setLabel(p.label);setUnverified(p.verified===false);}}catch{if(live)setError("Passage indisponible ou retiré. Réessaie ou passe à la suite.");}finally{if(live)setLoading(false);}})();
 },0);return()=>{live=false;clearTimeout(t);};},[item,focus,attempt]);
 function advance(result:"remembered"|"again"|"skipped"){if(!item||lastAdvanced.current===index)return;lastAdvanced.current=index;setLoading(true);setRevealed(false);setTarget(null);setResults(old=>[...old,result]);setIndex(n=>n+1);}
 function rate(ok:boolean){if(!item||!target||!revealed||loading||lastAdvanced.current===index)return;const map=readLocal<MemoryMap>(memoryKey,{});if(!writeLocal(memoryKey,{...map,[item.key]:rateMemory(map[item.key],ok)})){setError("Stockage indisponible. La révision n’a pas été enregistrée.");return;}writeLocal(memoryTitlesKey,{...readLocal<Record<string,string>>(memoryTitlesKey,{}),[item.key]:item.title});advance(ok?"remembered":"again");onRated();}
 return <section className={css.panel} aria-label="Séance guidée"><div className={css.sessionHead}><h2><GraduationCap size={22}/> Séance guidée</h2><button onClick={onExit}>Quitter</button></div><progress aria-label="Progression de la séance" max={items.length} value={index}/>
 {!item?<><h3><Check size={20}/> Séance terminée</h3><div className={css.metrics}><div><strong>{results.filter(r=>r==="remembered").length}</strong> Retenus</div><div><strong>{results.filter(r=>r==="again").length}</strong> À revoir</div><div><strong>{results.filter(r=>r==="skipped").length}</strong> Passés</div></div><button className={css.primary} onClick={onExit}>Retour au calendrier</button></>:<><p className={css.muted}>{index+1} / {items.length} · Niveau {item.stage}/4</p><h3 dir="auto">{item.title}</h3>{label&&<p>{label}</p>}
 {loading?<p role="status">Chargement du passage publié…</p>:target?<><p>Récite en {studyLanguage(target.language)} ou écris ta réponse avant de révéler le texte.</p>{target.fallback&&<p className={css.muted}>La langue préférée n’est pas disponible pour ce passage.</p>}{unverified&&<p className={css.muted}>Source ou traduction à relire.</p>}
 {!revealed?<><label>Ta réponse (facultative)<textarea dir={target.language==="ar"?"rtl":"auto"} rows={3} maxLength={30000} value={answer} onChange={e=>setAnswer(e.target.value)}/></label>{hint&&<p dir="auto" className={css.alert}>{studyHint(target.text)}</p>}<div className={css.actions}><button onClick={()=>setHint(!hint)}>{hint?"Masquer l’indice":"Afficher un indice"}</button><button className={css.primary} onClick={()=>setRevealed(true)}>Révéler le passage</button></div></>:<>{answer.trim()&&<div><strong>Ta réponse</strong><p className={css.studySource} dir="auto">{answer}</p></div>}<div className={css.studySource} dir={target.language==="ar"?"rtl":"auto"} lang={target.language==="phonetic"?"fr":target.language}>{target.text}</div><p className={css.muted}>Compare avec le texte source, puis évalue-toi. Aucun score automatique.</p><div className={css.actions}><button onClick={()=>rate(false)}>À revoir</button><button className={css.primary} onClick={()=>rate(true)}>Je m’en souviens</button></div></>}</>:<button onClick={()=>{setLoading(true);setAttempt(n=>n+1);}}>Réessayer</button>}
 {error&&<p role="alert">{error}</p>}<div className={css.actions}><button onClick={()=>advance("skipped")}>Passer <ArrowRight size={16}/></button><Link className={css.link} href={item.href}>Ouvrir dans le lecteur</Link></div></>}
 <p className={css.muted}>Évaluation enregistrée localement. La séance ne modifie pas les passages marqués lus.</p></section>;
}
