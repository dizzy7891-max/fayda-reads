"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,BookOpen} from "lucide-react";
import Link from "./SmartLink";
import {useInterfaceLanguage} from "./InterfaceLanguage";
import {useMobile} from "./MobileProvider";
import {cardTitle,fallbackBooks,type BookCard,type PopularRow,loadPopularPeriod,type PopularPeriod} from "../lib/discovery-v10";
import {editorialItem,recommendCatalogue,title,author,type CatalogueItem} from "../lib/catalogue";
import {readLocal,storageKeys} from "../lib/reading";
import {editorialDisplay} from "../lib/editorial-display";
import {configured} from "../lib/supabase-config";
import {canExpand,chapterCards,homeShelves,isChapter,railHref,type RailCard,type ChapterCard} from "../lib/home-chapters";
import {brandCover} from "../lib/brand";
import CoverArt from "./CoverArt";
import css from "./HomeDiscovery.module.css";

function Rail({books,label,whole,headingLevel=3}:{books:RailCard[];label:string;whole?:BookCard;headingLevel?:2|3}){
 const {tr}=useInterfaceLanguage();
 const ref=useRef<HTMLDivElement>(null);
 const mobile=useMobile();
 const move=(n:number)=>ref.current?.scrollBy({left:n*(getComputedStyle(ref.current).direction==="rtl"?-1:1)*(ref.current.clientWidth*.8),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 return <div className={css.group}><div className={css.heading}>{headingLevel===2?<h2>{label}</h2>:<h3>{label}</h3>}{books.length>2&&<div className={css.nav}><button type="button" aria-label={label+" ←"} onClick={()=>move(-1)}><ChevronLeft size={17}/></button><button type="button" aria-label={label+" →"} onClick={()=>move(1)}><ChevronRight size={17}/></button></div>}</div>
 <div ref={ref} className={css.rail} role="region" tabIndex={0} aria-label={label}>{books.map(b=>{
  const chapter=isChapter(b),name=chapter?b.shortTitle:cardTitle(b),arabic=chapter?b.shortArabic:b.title_ar;
  return <Link className={css.card} key={(chapter?"chapter":b.kind)+":"+b.id} href={railHref(b)} aria-label={chapter?b.title:undefined} title={chapter?b.title:undefined}><div className={css.cover} data-tone={brandCover("editorial",undefined,b.id)}><CoverArt url={b.cover_url||undefined} enabled={mobile.ready&&!mobile.dataSaver}/>{arabic&&<span className={css.ar} lang="ar" dir="rtl">{editorialDisplay(arabic).arabic||arabic}</span>}{(!arabic||arabic!==name)&&<strong dir="auto">{name}</strong>}</div><span className={css.name} dir="auto">{name}</span>{chapter?<small className={css.meta}>{b.text_count} {tr(b.text_count===1?"texte":"textes",b.text_count===1?"text":"texts","نص")}</small>:b.kind==="text"&&editorialDisplay(b.title).excerpt&&<small className={css.meta}>Extrait</small>}</Link>
 })}</div>{whole&&<Link className={css.whole} href={railHref(whole)}>{label==="Al-Jamiu"?tr("Voir tout Al-Jamiu","View all Al-Jamiu","عرض الجامع كاملاً"):tr("Voir tout l’ouvrage","View the entire book","عرض الكتاب كاملاً")} <ChevronRight size={15}/></Link>}</div>;
}
export function PopularList({rows}:{rows:PopularRow[]}){
 return <div className={css.list}>{rows.map(r=>{const w=editorialItem(r);return <Link key={r.id} href={w.href}><BookOpen size={21}/><div><strong dir="auto">{title(w)}</strong><small>{w.sub_collection||w.collection} · {r.reads} lecture{r.reads===1?"":"s"}</small></div><ChevronRight size={16}/></Link>})}</div>;
}
export default function HomeDiscovery({items,initialBooks}:{items:CatalogueItem[];initialBooks?:BookCard[]}){
 const {tr}=useInterfaceLanguage();
 const mobile=useMobile();
 const [period,setPeriod]=useState<PopularPeriod>(30),[actualPeriod,setActualPeriod]=useState<PopularPeriod>(30),[legacy,setLegacy]=useState(false);
 const [popularStatus,setPopularStatus]=useState<"loading"|"ready"|"error">("loading");
 const [booksResolved,setBooksResolved]=useState(initialBooks!==undefined);
 const [books,setBooks]=useState<BookCard[]|null>(initialBooks??null),[popular,setPopular]=useState<PopularRow[]>([]),[curated,setCurated]=useState<BookCard[]>([]),[personal,setPersonal]=useState<{work:CatalogueItem;reason:string}[]>([]);
 useEffect(()=>{if(!configured)return;let live=true;void(async()=>{try{const {getSupabase}=await import("../lib/supabase");const db=getSupabase();const [b,c]=await Promise.all([initialBooks?Promise.resolve({data:initialBooks,error:null}):db.rpc("fayda_home_books_v10").range(0,999),db.rpc("fayda_curated_v10").limit(12)]);if(!live)return;if(!b.error)setBooks(b.data||[]);if(!c.error)setCurated(c.data||[]);}catch{/* keep catalogue fallback */}finally{if(live)setBooksResolved(true);}})();return()=>{live=false};},[]);
 useEffect(()=>{let live=true;const t=setTimeout(()=>{setPopularStatus("loading");setPopular([]);if(!configured){setPopularStatus("error");return;}void loadPopularPeriod(period,5).then(r=>{if(live){setPopular(r.rows);setActualPeriod(r.period);setLegacy(r.legacy);setPopularStatus("ready");}}).catch(()=>{if(live)setPopularStatus("error");});},0);return()=>{live=false;clearTimeout(t);};},[period]);
 // Personal suggestions use the already loaded public catalogue (no extra fetch).
 useEffect(()=>{if(!configured||!mobile.ready||mobile.dataSaver||readLocal<boolean>("fayda_v8_recommend",false)!==true){setPersonal([]);return;}try{const f=readLocal<string[]>("fayda_v2_favorites",[]),r=Object.keys(readLocal<Record<string,unknown>>(storageKeys.progress,{})),i=readLocal<string[]>("fayda_v8_interests",[]);if(!Array.isArray(f)||!Array.isArray(i)||!(f.length||r.length||i.length)){setPersonal([]);return;}setPersonal(recommendCatalogue(items,f,r,i,5).filter(x=>x.score>1));}catch{setPersonal([]);}},[mobile.ready,mobile.dataSaver,items]);
 const base=useMemo(()=>books??fallbackBooks(items),[books,items]);
 const key=JSON.stringify(base.filter(canExpand).map(b=>b.id).sort());
 const [indexes,setIndexes]=useState<Record<string,import("../lib/public-reading").HomeChapterIndex>>({});
 useEffect(()=>{
  if(!configured||!booksResolved)return;
  let live=true;
  const ids=JSON.parse(key) as string[];
  if(ids.length)void import("../lib/public-reading").then(({fetchPublicHomeChapterIndexes})=>fetchPublicHomeChapterIndexes(ids)).then(result=>{if(live)setIndexes(result);}).catch(()=>{if(live)setIndexes({});});
  return()=>{live=false};
 },[key,booksResolved]);
 const chapters=useMemo(()=>{
  const result:Record<string,ChapterCard[]>={};
  for(const b of base)if(indexes[b.id])result[b.id]=chapterCards(b,indexes[b.id]);
  return result;
 },[base,indexes]);
 const groups=homeShelves(base,chapters);
 const recent=(books||[]).filter(b=>b.published_at&&Date.parse(b.published_at)>0).sort((a,b)=>Date.parse(b.published_at!)-Date.parse(a.published_at!)).slice(0,8);
 return <>
 {groups.length>0&&<section className={css.shelf}><div className={css.heading}><h2>{tr("Le patrimoine de la Fayḍa","The heritage of the Fayḍa","تراث الفيضة")}</h2><Link href="/bibliotheque-patrimoine">{tr("Tout voir","See all","عرض الكل")} ›</Link></div>{groups.map(g=><Rail key={g.key} books={g.cards} label={g.label} whole={g.whole}/>)}</section>}
 {(popular.length>0||period===7)&&<section className={css.shelf}><div className={css.heading}><h2>{tr("Les plus lus","Most read","الأكثر قراءة")}</h2><Link href="/lectures-populaires">{tr("Tout voir","See all","عرض الكل")} ›</Link></div><div className={css.periods}>{([7,30] as const).map(n=><button key={n} aria-pressed={actualPeriod===n} disabled={legacy&&n===7} onClick={()=>setPeriod(n)}>{n} {tr("jours","days","أيام")}</button>)}</div>{legacy&&<small className={css.meta}>{tr("Classement sur 30 jours uniquement","30-day ranking only","ترتيب ٣٠ يوما فقط")}</small>}{popular.length?<PopularList rows={popular}/>:<p className={css.meta}>{popularStatus==="error"?tr("Classement indisponible pour le moment.","Ranking currently unavailable.","الترتيب غير متاح حاليا."):popularStatus==="loading"?tr("Chargement…","Loading…","جار التحميل…"):tr("Le classement apparaîtra dès que suffisamment de lectures volontaires auront été enregistrées.","Rankings will appear once enough voluntary reads are recorded.","سيظهر الترتيب بعد تسجيل عدد كافٍ من القراءات الطوعية.")}</p>}</section>}
 {recent.length>0&&<section className={css.shelf}><Rail headingLevel={2} label={tr("Nouveautés du patrimoine","New heritage publications","جديد التراث")} books={recent}/></section>}
 {curated.length>0&&<section className={css.shelf}><h2>{tr("À découvrir","Discover","للاكتشاف")}</h2><Rail label={tr("Sélection éditoriale","Editorial selection","اختيارات التحرير")} books={curated}/></section>}
 {personal.length>0&&<section className={css.shelf}><div className={css.heading}><h2>{tr("Pour toi","For you","لك")}</h2><Link href="/explorer">{tr("Préférences","Preferences","التفضيلات")} ›</Link></div><div className={css.list}>{personal.map(({work:w,reason})=><Link href={w.href} key={w.source+":"+w.id}><BookOpen size={20}/><div><strong dir="auto">{title(w)}</strong><small>{author(w)} · {w.collection}</small><small>{reason}</small></div><ChevronRight size={16}/></Link>)}</div></section>}
 </>;
}
