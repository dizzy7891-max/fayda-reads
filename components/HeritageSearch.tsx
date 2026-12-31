"use client";
import {editorialTitle} from "../lib/editorial-display";
import {useEffect,useRef,useState} from "react";
import Link from "./SmartLink";
import {Search,ChevronRight,ArrowLeft,BookOpen,ArrowRight,X} from "lucide-react";
import {searchKey,type SearchField} from "../lib/search-text";
import {searchPublicLibrary,type SearchHit} from "../lib/public-reading";
import css from "./HeritageSearch.module.css";
const fields:{id:SearchField;label:string}[]=[{id:"all",label:"Tout"},{id:"title",label:"Titres et recueils"},{id:"ar",label:"Arabe"},{id:"phonetic",label:"Phonétique"},{id:"fr",label:"Français"},{id:"en",label:"Anglais"}];
const languageLabels:Record<string,string>={ar:"Arabe",phonetic:"Phonétique",fr:"Français",en:"Anglais",title:"Titre ou incipit"};
type Criteria={q:string;field:SearchField;collection:string};
export default function HeritageSearch(){
 const [q,setQ]=useState(""),[field,setField]=useState<SearchField>("all"),[collection,setCollection]=useState(""),[hits,setHits]=useState<SearchHit[]>([]),[page,setPage]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(""),[done,setDone]=useState(false),[more,setMore]=useState(false),[legacy,setLegacy]=useState(false),[criteria,setCriteria]=useState<Criteria>({q:"",field:"all",collection:""});
 const initialized=useRef(false),request=useRef(0),resultRef=useRef<HTMLElement>(null);
 async function run(p:number,c:Criteria){
  if(searchKey(c.q).length<2)return;
  const id=++request.current;setBusy(true);setError("");setDone(false);setHits([]);
  try{const r=await searchPublicLibrary(c.q,c.field,c.collection,p);if(id!==request.current)return;setHits(r.hits);setPage(p);setMore(r.more);setLegacy(r.legacy);setDone(true);if(p>0)resultRef.current?.scrollIntoView({block:"start"});}
  catch(e){if(id===request.current)setError(e instanceof Error?e.message:"Recherche indisponible.");}
  finally{if(id===request.current)setBusy(false);}
 }
 useEffect(()=>{if(initialized.current)return;initialized.current=true;const initial=(new URLSearchParams(location.search).get("q")||"").slice(0,120);if(searchKey(initial).length>=2){const c:Criteria={q:initial,field:"all",collection:""};setQ(initial);setCriteria(c);void run(0,c);}},[]);
 function submit(){const c={q:q.trim(),field,collection:collection.trim()};setCriteria(c);void run(0,c);}
 function clear(){request.current++;setBusy(false);setQ("");setHits([]);setDone(false);setError("");}
 return <main className={css.root}>
 <header className={css.header}><Link href="/" className={css.brand}><span className="fayda-mark"/>FaydaReads</Link><Link href="/bibliotheque-patrimoine"><ArrowLeft size={16}/> Patrimoine</Link></header>
 <h1>Rechercher dans le patrimoine</h1>
 <form className={css.form} onSubmit={e=>{e.preventDefault();submit();}}>
 <label htmlFor="heritage-query">Titre, auteur ou extrait d’un vers</label>
 <div className={css.inputRow}><Search size={20}/><input id="heritage-query" dir="auto" type="search" placeholder="Arabe, phonétique, français…" required maxLength={120} value={q} onChange={e=>setQ(e.target.value)}/>{q&&<button type="button" aria-label="Effacer la recherche" onClick={clear}><X size={18}/></button>}</div>
 <div className={css.fields} aria-label="Champ de recherche">{fields.map(f=><button type="button" key={f.id} aria-pressed={field===f.id} onClick={()=>setField(f.id)}>{f.label}</button>)}</div>
 <details className={css.filters}><summary>Filtrer par recueil</summary><label>Nom exact du recueil<input maxLength={120} value={collection} onChange={e=>setCollection(e.target.value)}/></label></details>
 <button className={css.primary} disabled={busy||searchKey(q).length<2}><Search size={17}/>{busy?"Recherche…":"Rechercher"}</button>
 </form>
 {busy&&<p role="status" className={css.status}>Recherche dans les textes publiés…</p>}
 {error&&<p role="alert" className={css.status}>{error} <button onClick={()=>void run(page,criteria)}>Réessayer</button></p>}
 {done&&<section className={css.results} ref={resultRef} aria-label="Résultats">
 <div className={css.resultHeading}><h2>Résultats</h2><span>Page {page+1}</span></div>
 <p role="status" className={css.status}>{hits.length} résultat(s) sur cette page pour « {criteria.q} ».</p>
 {legacy&&<p className={css.status}>Recherche classique active. L’installation SQL V10.3 est nécessaire pour les résultats par vers et le classement amélioré.</p>}
 {!hits.length&&<p>Essaie un autre mot, une autre transcription ou retire le filtre du recueil.</p>}
 {hits.map(h=><Link key={h.id+":"+(h.passage_id||"title")} className={css.hit} href={"/patrimoine?"+new URLSearchParams({oeuvre:h.id,...(h.passage_id?{passage:h.passage_id}:{})}).toString()}>
 <div><span className={css.hitLabel}>{h.position?"Passage "+h.position:"Texte"}{h.language?" · "+(languageLabels[h.language]||""):""}</span>
 <strong dir="auto">{editorialTitle(h.title)}</strong><small>{h.book_title||h.collection} · {h.author}</small>
 {h.snippet&&<p lang={h.language==="ar"?"ar":h.language==="en"?"en":undefined} dir={h.language==="ar"?"rtl":"auto"}>{h.snippet}</p>}
 <span className={css.open}>{h.passage_id?"Lire le passage":"Ouvrir le texte"} <ArrowRight size={14}/></span></div><ChevronRight size={19}/></Link>)}
 {(page>0||more)&&<nav className={css.pagination} aria-label="Pages de résultats"><button disabled={busy||page===0} onClick={()=>void run(page-1,criteria)}><ArrowLeft size={16}/> Précédent</button><button disabled={busy||!more} onClick={()=>void run(page+1,criteria)}>Suivant <ArrowRight size={16}/></button></nav>}
 </section>}
 <Link className={css.studyLink} href="/intelligence"><BookOpen size={17}/> Explorer et étudier les passages <ChevronRight size={16}/></Link>
 </main>;
}
