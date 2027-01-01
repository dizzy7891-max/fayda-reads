"use client";
import {useState,useRef,useEffect} from "react";
import {ArrowLeft,Check,GraduationCap,Repeat,Eye} from "lucide-react";
import Link from "./SmartLink";
import {type ReadingBook,readLocal,writeLocal} from "../lib/reading";
import {memoryKey,memoryTitlesKey,memoryId,type MemoryMap} from "../lib/learning";
import {defaultPlan,planKey,validPlan,todayCount,type StudyPlan} from "../lib/study-plan";
import {practiceQueue,maskedText,poemProgress,recordPractice,MAX_SESSION,type PracticeFilter} from "../lib/poem-practice";
import {useInterfaceLanguage} from "./InterfaceLanguage";
import css from "./PoemPractice.module.css";
type Queue=ReturnType<typeof practiceQueue>;
type Outcome="remembered"|"again"|"skipped";
export default function PoemPractice({book,index,memory,onRated,onExit}:{book:ReadingBook;index:number;memory:MemoryMap;onRated:(map:MemoryMap)=>void;onExit:()=>void}){
 const {tr}=useInterfaceLanguage();
 const [first,setFirst]=useState(index+1),[last,setLast]=useState(Math.min(book.passages.length,index+5)),[filter,setFilter]=useState<PracticeFilter>("range"),[focus,setFocus]=useState<StudyPlan["focus"]>("ar"),[reps,setReps]=useState(3);
 const [goal,setGoal]=useState(defaultPlan.goal);
 const [session,setSession]=useState<Queue|null>(null),[cursor,setCursor]=useState(0),[step,setStep]=useState<"repeat"|"mask"|"recall"|"reveal">("repeat"),[count,setCount]=useState(0),[answer,setAnswer]=useState(""),[results,setResults]=useState<Outcome[]>([]),[error,setError]=useState("");
 const lock=useRef(false),heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{const plan=readLocal(planKey,defaultPlan);if(validPlan(plan)){setFocus(plan.focus);setGoal(plan.goal);setLast(Math.min(book.passages.length,index+plan.goal));}heading.current?.focus();},[]);
 const info=poemProgress(book.passages,book.id,memory),queue=practiceQueue(book.passages,book.id,memory,first,last,filter,focus),item=session?.[cursor];
 const names={repeat:tr("Répéter","Repeat","التكرار"),mask:tr("Mots masqués","Hidden words","كلمات مخفية"),recall:tr("Réciter de mémoire","Recall","التسميع"),reveal:tr("Vérifier","Check","التحقق")};
 function begin(){if(!queue.length)return;setSession(queue);setCursor(0);setResults([]);reset();}
 function reset(){setStep("repeat");setCount(0);setAnswer("");setError("");lock.current=false;}
 function advance(result:Outcome){
  if(!item||lock.current)return;lock.current=true;
  if(result!=="skipped"){
   const current=readLocal<MemoryMap>(memoryKey,{}),next=recordPractice(current,book.id,item.passage.id,result==="remembered");
   if(!writeLocal(memoryKey,next)){lock.current=false;setError(tr("Stockage indisponible. La révision n’a pas été enregistrée.","Storage unavailable. Review not saved.","التخزين غير متاح. لم تُحفظ المراجعة."));return;}
   writeLocal(memoryTitlesKey,{...readLocal<Record<string,string>>(memoryTitlesKey,{}),[memoryId(book.id,item.passage.id)]:book.title.slice(0,1000)});onRated(next);
  }
  setResults(v=>[...v,result]);setCursor(c=>c+1);setStep("repeat");setCount(0);setAnswer("");setError("");
 }
 useEffect(()=>{lock.current=false;heading.current?.focus();},[cursor,session]);
 function exit(){if(session&&item&&results.length<session.length&&!window.confirm(tr("Quitter la séance ? Les évaluations déjà enregistrées sont conservées.","Leave this session? Saved reviews will be kept.","هل تريد إنهاء الجلسة؟ ستُحفظ التقييمات المسجلة.")))return;onExit();}
 function restart(){setSession(null);setResults([]);setCursor(0);reset();}
 return <section className={css.root} aria-label={tr("Entraînement de mémorisation","Memorisation practice","التدريب على الحفظ")}>
 <header className={css.header}><button type="button" onClick={exit}><ArrowLeft size={18}/>{tr("Retour à la lecture","Back to reading","العودة إلى القراءة")}</button><GraduationCap size={26}/></header>
 <h1 tabIndex={-1} ref={heading}>{tr("Mémoriser ce texte","Memorise this text","حفظ هذا النص")}</h1>{(!session||!item)&&<p className={css.title} dir="auto">{book.title}</p>}
 {!session?<><div className={css.metrics}><div><strong>{info.tracked}/{info.total}</strong>{tr("Travaillés","Practised","تم التدريب")}</div><div><strong>{info.due}</strong>{tr("À revoir","Due","للمراجعة")}</div><div><strong>{info.consolidated}</strong>{tr("Niveau 4","Level 4","المستوى ٤")}</div></div>
 <section className={css.panel}><p className={css.muted}>{tr("Objectif du jour","Daily goal","هدف اليوم")} : {todayCount(memory)}/{goal}</p><h2>{tr("Préparer ma séance","Prepare my session","إعداد الجلسة")}</h2>
 <div className={css.fields}><label>{tr("Du passage","From passage","من المقطع")}<input type="number" min={1} max={book.passages.length} value={first} onChange={e=>{const n=Math.max(1,Math.min(book.passages.length,Math.floor(+e.target.value)||1));setFirst(n);setLast(v=>Math.max(v,n));}}/></label><label>{tr("Au passage","To passage","إلى المقطع")}<input type="number" min={first} max={book.passages.length} value={last} onChange={e=>setLast(Math.max(first,Math.min(book.passages.length,Math.floor(+e.target.value)||first)))}/></label></div>
 <button type="button" onClick={()=>{setFirst(1);setLast(book.passages.length);}}>{tr("Tout le texte","Entire text","النص كله")}</button>
 <label>{tr("Passages à travailler","Passages to practise","المقاطع للتدريب")}<select value={filter} onChange={e=>setFilter(e.target.value as PracticeFilter)}><option value="range">{tr("Tous dans la série","All in range","كل المقاطع في النطاق")}</option><option value="due">{tr("Révisions dues","Due reviews","المراجعات المستحقة")}</option><option value="new">{tr("Pas encore évalués","Not yet rated","لم تُقيّم بعد")}</option></select></label>
 <div className={css.fields}><label>{tr("Langue","Language","اللغة")}<select value={focus} onChange={e=>setFocus(e.target.value as StudyPlan["focus"])}><option value="ar">{tr("Arabe","Arabic","العربية")}</option><option value="fr">{tr("Français","French","الفرنسية")}</option><option value="en">{tr("Anglais","English","الإنجليزية")}</option></select></label><label>{tr("Répétitions par passage","Repetitions per passage","التكرار لكل مقطع")}<select value={reps} onChange={e=>setReps(+e.target.value)}>{[1,3,5,10].map(n=><option key={n} value={n}>{n}×</option>)}</select></label></div>
 <p className={css.muted}>{queue.length} {tr("passage(s) pour cette séance","passage(s) in this session","مقطع في هذه الجلسة")}{queue.length===MAX_SESSION?" · "+tr("30 maximum par séance","30 maximum per session","٣٠ كحد أقصى لكل جلسة"):""}</p>
 <button className={css.primary} disabled={!queue.length} onClick={begin}>{tr("Commencer l’entraînement","Start practice","ابدأ التدريب")}</button></section></>:!item?<section className={css.panel}><h2><Check size={22}/>{tr("Séance terminée","Session complete","اكتملت الجلسة")}</h2><div className={css.metrics}><div><strong>{results.filter(r=>r==="remembered").length}</strong>{tr("Retenus","Remembered","تم الحفظ")}</div><div><strong>{results.filter(r=>r==="again").length}</strong>{tr("À revoir","Practise again","للمراجعة")}</div><div><strong>{results.filter(r=>r==="skipped").length}</strong>{tr("Passés","Skipped","تم التخطي")}</div></div><p>{tr("Les prochaines révisions figurent dans Mon apprentissage.","Upcoming reviews are in My learning.","تجد المراجعات القادمة في تعلّمي.")}</p><Link className={css.primary} href="/apprendre">{tr("Mon apprentissage","My learning","تعلّمي")}</Link><button onClick={restart}>{tr("Nouvelle séance","New session","جلسة جديدة")}</button></section>:<section className={css.panel}><div className={css.sessionStatus}><strong>{cursor+1} / {session.length}</strong><span>{tr("Passage","Passage","المقطع")} {item.position}</span></div><progress aria-label={tr("Progression de la séance","Session progress","تقدم الجلسة")} value={cursor} max={session.length}/>
 <ol className={css.steps}>{(Object.keys(names) as (keyof typeof names)[]).map((s,i)=><li key={s} aria-current={s===step?"step":undefined}><span>{i+1}</span>{names[s]}</li>)}</ol>
 {item.target.fallback&&<p className={css.muted}>{tr("Langue demandée indisponible ; une autre langue est affichée.","Requested language unavailable; another language is shown.","اللغة المطلوبة غير متاحة؛ تُعرض لغة أخرى.")}</p>}{item.passage.verified===false&&<p className={css.muted}>{tr("Texte ou traduction à relire.","Text or translation needs review.","النص أو الترجمة بحاجة إلى مراجعة.")}</p>}
 {step==="repeat"&&<><p>{tr("Lis à voix haute, puis compte chaque répétition.","Read aloud and count each repetition.","اقرأ بصوت مرتفع ثم احسب كل تكرار.")}</p><p className={css.source} dir={item.target.language==="ar"?"rtl":"auto"} lang={item.target.language==="ar"?"ar":undefined}>{item.target.text}</p><button className={css.primary} onClick={()=>{if(count+1>=reps){setStep("mask");}setCount(v=>Math.min(reps,v+1));}}><Repeat size={18}/>{tr("Répétition faite","Repetition done","تم التكرار")} · {count}/{reps}</button></>}
 {step==="mask"&&<><p>{tr("Complète les mots manquants de mémoire.","Recall the missing words.","أكمل الكلمات الناقصة من الذاكرة.")}</p><p className={css.source} dir={item.target.language==="ar"?"rtl":"auto"} lang={item.target.language==="ar"?"ar":undefined}>{maskedText(item.target.text)}</p><button className={css.primary} onClick={()=>setStep("recall")}>{tr("Masquer tout le passage","Hide full passage","إخفاء المقطع كاملاً")}</button></>}
 {step==="recall"&&<><p>{tr("Récite sans regarder, ou écris ta réponse.","Recite without looking, or write your answer.","سمّع دون النظر أو اكتب إجابتك.")}</p><label>{tr("Ma réponse (facultative)","My answer (optional)","إجابتي (اختيارية)")}<textarea dir={item.target.language==="ar"?"rtl":"auto"} rows={4} maxLength={30000} value={answer} onChange={e=>setAnswer(e.target.value)}/></label><button className={css.primary} onClick={()=>setStep("reveal")}><Eye size={18}/>{tr("Révéler le passage","Reveal passage","إظهار المقطع")}</button></>}
 {step==="reveal"&&<>{answer.trim()&&<p dir="auto" className={css.answer}>{answer}</p>}<p className={css.source} dir={item.target.language==="ar"?"rtl":"auto"} lang={item.target.language==="ar"?"ar":undefined}>{item.target.text}</p><p>{tr("Compare avec le texte puis évalue-toi.","Compare with the text, then rate yourself.","قارن بالنص ثم قيّم نفسك.")}</p><div className={css.fields}><button onClick={()=>advance("again")}>{tr("À revoir","Practise again","للمراجعة")}</button><button className={css.primary} onClick={()=>advance("remembered")}>{tr("Je m’en souviens","I remember","أتذكر")}</button></div></>}
 {error&&<p role="alert">{error}</p>}<button onClick={()=>advance("skipped")}>{tr("Passer sans évaluer","Skip without rating","تخطّ دون تقييم")}</button>
 </section>}
 <p className={css.muted}>{tr("Auto-évaluation locale. Ne modifie ni le texte publié ni les passages marqués lus. Pas de note automatique ni d’enregistrement vocal.","Local self-assessment. Published text and reading marks remain unchanged. No automatic score or voice recording.","تقييم ذاتي محلي. لا يعدّل النص المنشور أو المقاطع المقروءة. لا تقييم آلي ولا تسجيل صوتي.")}</p></section>;
}
