"use client";
import { useEffect, useState } from "react";
import Link from "./SmartLink";
import { ArrowLeft, Search, BookOpen } from "lucide-react";
import styles from "./CorpusReview.module.css";

type Verse = { id: string; position: number; source_number: number; arabic: string; transliteration: string | null; translations: { fr: string | null; en: string | null } };
type Poem = { id: string; position: number; title_ar: string; incipit_ar: string; incipit_transliteration: string; letter_label_original: string; verse_count: number; verses: Verse[] };
export type Corpus = { collection: { title: string; source_filename: string }; statistics: { poems: number; verses: number; french_present: number; english_present: number }; poems: Poem[] };
const normalize = (s: string) => s.normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").toLocaleLowerCase();
function readChoice<T>(key: string, fallback: T): T { try {return JSON.parse(localStorage.getItem(key)||"null")??fallback;} catch{return fallback;} }
function saveChoice(key: string, value: unknown) {try {localStorage.setItem(key,JSON.stringify(value));}catch{/* Private mode */}}

export default function CorpusReview({corpus}: {corpus: Corpus}) {
  const [query,setQuery]=useState("");
  const [selected,setSelected]=useState<string|null>(null);
  const [lang,setLang]=useState<"fr"|"en"|"none">("fr");
  const [phonetic,setPhonetic]=useState(true);
  const [size,setSize]=useState(30);
  const [page,setPage]=useState(1);
  const [position,setPosition]=useState(1);
  const [ready,setReady]=useState(false);
  useEffect(()=>{const timer=window.setTimeout(()=>{setSelected(readChoice("fayda_review_poem",null));setLang(readChoice("fayda_review_lang","fr"));setPhonetic(readChoice("fayda_review_phonetic",true));setSize(readChoice("fayda_review_size",30));setPosition(readChoice("fayda_review_pos",1));setReady(true);},0);return()=>window.clearTimeout(timer);},[]);
  useEffect(()=>{if(!ready)return;saveChoice("fayda_review_poem",selected);saveChoice("fayda_review_lang",lang);saveChoice("fayda_review_phonetic",phonetic);saveChoice("fayda_review_size",size);saveChoice("fayda_review_pos",position);},[ready,selected,lang,phonetic,size,position]);
  const poem=corpus.poems.find(p=>p.id===selected);
  const list=corpus.poems.filter(p=>normalize([p.title_ar,p.incipit_ar,p.incipit_transliteration,p.letter_label_original].join(" ")).includes(normalize(query)));
  function open(p:Poem){setSelected(p.id);setPosition(1);window.scrollTo({top:0});}
  return <main className={styles.root}><header><Link href="/"><ArrowLeft size={17}/> Accueil</Link><strong>FaydaReads · Relecture locale</strong></header>
  <div className={styles.warning}>Corpus fourni par le porteur du projet · À relire. Cet espace est disponible uniquement en développement et ne publie aucun texte.</div>
  {!poem?<><h1>{corpus.collection.title}</h1><p>{corpus.statistics.poems} poèmes · {corpus.statistics.verses.toLocaleString("fr-FR")} vers · source : {corpus.collection.source_filename}</p><label className={styles.search}><Search size={18}/><input value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder="Rechercher en arabe ou en phonétique…" aria-label="Rechercher dans le corpus"/></label><p className={styles.sub}>{list.length} résultat(s)</p><div className={styles.list}>{list.slice((page-1)*24,page*24).map(p=><button key={p.id} onClick={()=>open(p)}><BookOpen size={21}/><div><strong>{p.incipit_transliteration}</strong><span lang="ar" dir="rtl">{p.incipit_ar}</span><small>{p.letter_label_original} · {p.verse_count} vers</small></div></button>)}</div><div className={styles.pagination}><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>Précédent</button><span>Page {page} / {Math.max(1,Math.ceil(list.length/24))}</span><button disabled={page*24>=list.length} onClick={()=>setPage(p=>p+1)}>Suivant</button></div></>:<><button className={styles.back} onClick={()=>{setSelected(null);setPosition(1);}}>← Retour au corpus</button><h1 lang="ar" dir="rtl">{poem.incipit_ar}</h1><h2>{poem.incipit_transliteration}</h2><p className={styles.sub}>À relire · {poem.letter_label_original} · {poem.verse_count} vers</p><div className={styles.toolbar}><label>Traduction<select value={lang} onChange={e=>setLang(e.target.value as typeof lang)}><option value="fr">Français</option><option value="en">Anglais</option><option value="none">Aucune</option></select></label><label className={styles.check}><input type="checkbox" checked={phonetic} onChange={e=>setPhonetic(e.target.checked)}/> Phonétique</label><label>Taille arabe<input type="range" min="22" max="48" value={size} onChange={e=>setSize(+e.target.value)}/></label><label>Vers<select value={Math.min(position,poem.verses.length)} onChange={e=>{setPosition(+e.target.value);document.getElementById("review-current")?.scrollIntoView({behavior:"smooth",block:"start"});}}>{poem.verses.map(v=><option key={v.id} value={v.position}>{v.source_number}</option>)}</select></label></div><article id="review-current" className={styles.verse}>{(()=>{const v=poem.verses[Math.min(Math.max(position,1),poem.verses.length)-1];return <><div className={styles.sub}>Vers {v.source_number} · {v.position}/{poem.verse_count}</div><div lang="ar" dir="rtl" className={styles.arabic} style={{fontSize:size}}>{v.arabic}</div>{phonetic&&<div className={styles.phonetic}>{v.transliteration||"Phonétique non renseignée"}</div>}{lang!=="none"&&<div lang={lang} className={styles.translation}>{v.translations[lang]||"Traduction non disponible — texte arabe conservé."}</div>}</>;})()}</article><div className={styles.pagination}><button disabled={position<=1} onClick={()=>setPosition(p=>p-1)}>Vers précédent</button><button disabled={position>=poem.verses.length} onClick={()=>setPosition(p=>p+1)}>Vers suivant</button></div></>}
  </main>;
}
